import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { Linking } from "react-native";
import { UserProfileModal } from "../features/profiles/components/UserProfileModal";
import { parseProfileLink } from "../features/profile/utils/profileLink";
import { parseThreadLink } from "../features/inbox/utils/threadLink";
import { useInboxStore } from "../store/useInboxStore";
import { useInboxSync } from "./useInboxSync";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Dimensions, Easing, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import Animated, { Easing as ReEasing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { lightHaptic } from "../utils/haptics";
import { useTabBarStore } from "../store/useTabBarStore";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createBottomTabNavigator, type BottomTabBarProps, type BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { CalendarDays, BriefcaseBusiness, LayoutGrid, MessageCircle, UserRound, Users } from "lucide-react-native";
import { elevation, iconSizes, iconStrokeWidth, typography } from "@dentsocia/ui-tokens";
import { AnnouncementFeedScreen } from "../features/feed/screens/AnnouncementFeedScreen";
import { FeedScreen } from "../features/feed/screens/FeedScreen";
import { CareerScreen } from "../features/jobs/screens/CareerScreen";
import { ProfileScreen } from "../features/profile/screens/ProfileScreen";
import { CreateCaseScreen } from "../features/cases/screens/CreateCaseScreen";
import { MessagesScreen } from "../features/inbox/screens/MessagesScreen";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { ClinicTodayScreen } from "../features/clinic/screens/ClinicTodayScreen";
import { ClinicJobsScreen } from "../features/clinic/screens/ClinicJobsScreen";
import { ClinicApplicantsScreen } from "../features/clinic/screens/ClinicApplicantsScreen";
import { OnboardingSetupModal } from "../features/onboarding/OnboardingSetupModal";
import { useAuthStore } from "../store/useAuthStore";
import { useTheme } from "../store/useThemeStore";

export type MainTabParamList = {
  Today: undefined;
  Jobs: { tab?: "jobs" | "discover" | "applications" | "postings" } | undefined;
  Flow: undefined;
  Messages: undefined;
  Profile: undefined;
  Create: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

interface IconProps { size?: number; color?: string; strokeWidth?: number }
function tabIcon(Icon: ComponentType<IconProps>) {
  return ({ color }: { color: string }) => <Icon size={iconSizes.md} color={color} strokeWidth={iconStrokeWidth} />;
}

const TodayIcon = tabIcon(CalendarDays);
const JobsIcon = tabIcon(BriefcaseBusiness);
const FlowIcon = tabIcon(LayoutGrid);
const MessagesIcon = tabIcon(MessageCircle);
const ProfileIcon = tabIcon(UserRound);
const CandidatesIcon = tabIcon(Users);

const BAR_PADDING = 5;
const BAR_GAP = 2;
const PILL_MS = 260;
const SCREEN_WIDTH = Dimensions.get("window").width;

// Sekmeler arası geçiş: sayfalar soldan/sağdan kayarak gelir. progress: -1 (solda) · 0 (odakta) · 1 (sağda).
// Akış → Mesajlar gibi sağdaki bir sekmeye geçişte yeni sayfa sağdan girer, eski sayfa sola çıkar.
type SceneInterpolator = NonNullable<BottomTabNavigationOptions["sceneStyleInterpolator"]>;
const slideSceneInterpolator: SceneInterpolator = ({ current }) => {
  return {
    sceneStyle: {
      opacity: current.progress.interpolate({ inputRange: [-1, -0.7, 0, 0.7, 1], outputRange: [0, 0.6, 1, 0.6, 0] }),
      transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-SCREEN_WIDTH * 0.35, 0, SCREEN_WIDTH * 0.35] }) }],
    },
  };
};

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const visibleRoutes = state.routes.filter((route) => route.name !== "Create");
  const activeVisibleIndex = Math.max(0, visibleRoutes.findIndex((route) => route.key === state.routes[state.index]?.key));
  const [barWidth, setBarWidth] = useState(0);
  const pillX = useSharedValue(0);
  const itemWidth = barWidth > 0 ? (barWidth - BAR_PADDING * 2 - BAR_GAP * (visibleRoutes.length - 1)) / visibleRoutes.length : 0;

  useEffect(() => {
    if (itemWidth === 0) return;
    pillX.value = withTiming(BAR_PADDING + activeVisibleIndex * (itemWidth + BAR_GAP), { duration: PILL_MS, easing: ReEasing.out(ReEasing.cubic) });
  }, [activeVisibleIndex, itemWidth, pillX]);

  // Parmağı kaldırmadan çubuk üzerinde kaydırarak sekmeler arasında hızlı geçiş (her geçişte titreşim).
  const activeIndexRef = useRef(activeVisibleIndex);
  activeIndexRef.current = activeVisibleIndex;
  const scrubIndexRef = useRef(-1);
  const scrubTo = useCallback(
    (x: number) => {
      if (itemWidth <= 0) return;
      const raw = Math.floor((x - BAR_PADDING) / (itemWidth + BAR_GAP));
      const index = Math.max(0, Math.min(visibleRoutes.length - 1, raw));
      if (index === scrubIndexRef.current) return;
      scrubIndexRef.current = index;
      const target = visibleRoutes[index];
      if (target && index !== activeIndexRef.current) {
        lightHaptic();
        navigation.navigate(target.name);
      }
    },
    [itemWidth, navigation, visibleRoutes],
  );
  const startScrub = useCallback(() => {
    scrubIndexRef.current = activeIndexRef.current;
  }, []);
  const scrubGesture = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-40, 40])
    .onStart(() => runOnJS(startScrub)())
    .onUpdate((event) => runOnJS(scrubTo)(event.x));

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pillX.value }] }));

  // Akış'ta aşağı kaydırınca çubuk aşağı süzülerek kaybolur, yukarı kaydırınca geri gelir.
  const hidden = useTabBarStore((state) => state.hidden);
  const hide = useSharedValue(0);
  const unreadThreads = useInboxStore((s) => s.unreadThreads);
  const pendingThreadId = useInboxStore((s) => s.pendingThreadId);
  // Bildirim / derin bağlantı bir sohbet açmak istediğinde Mesajlar sekmesine geç.
  useEffect(() => {
    if (pendingThreadId) navigation.navigate("Messages");
  }, [pendingThreadId, navigation]);
  useEffect(() => {
    hide.value = withTiming(hidden ? 1 : 0, { duration: 260, easing: ReEasing.out(ReEasing.cubic) });
  }, [hidden, hide]);
  const hideStyle = useAnimatedStyle(() => ({
    opacity: 1 - hide.value,
    transform: [{ translateY: hide.value * (110 + insets.bottom) }],
  }));

  return (
    <Animated.View style={[styles.tabBarWrap, { paddingBottom: Math.max(insets.bottom, 8) }, hideStyle]} pointerEvents={hidden ? "none" : "box-none"}>
      <GestureDetector gesture={scrubGesture}>
      <View
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
        style={[
          styles.tabBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
          Platform.select<ViewStyle>({ ios: elevation.medium.ios, android: elevation.medium.android }),
        ]}
      >
        {itemWidth > 0 ? <Animated.View pointerEvents="none" style={[styles.pill, { width: itemWidth, backgroundColor: colors.iceBg }, pillStyle]} /> : null}
        {visibleRoutes.map((route) => {
          const index = state.routes.findIndex((item) => item.key === route.key);
          const focused = state.index === index;
          const options = descriptors[route.key].options;
          const color = focused ? colors.accentGold : colors.textSecondary;
          return (
            <Pressable
              key={route.key}
              style={styles.tabItem}
              accessibilityRole="button"
              accessibilityLabel={options.title ?? route.name}
              onPress={() => {
                if (!focused) lightHaptic();
                navigation.navigate(route.name);
              }}
            >
              <View>
                {options.tabBarIcon?.({ focused, color, size: iconSizes.md })}
                {route.name === "Messages" && unreadThreads > 0 ? (
                  <View style={[styles.tabBadge, { backgroundColor: colors.danger, borderColor: colors.surface }]} accessibilityLabel={`${unreadThreads} okunmamış sohbet`}>
                    <Text style={styles.tabBadgeText}>{unreadThreads > 9 ? "9+" : unreadThreads}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}>{options.title}</Text>
            </Pressable>
          );
        })}
      </View>
      </GestureDetector>
    </Animated.View>
  );
}

function renderTabBar(props: BottomTabBarProps) { return <CustomTabBar {...props} />; }

export function MainTabNavigator() {
  const { colors } = useTheme();
  const role = useAuthStore((state) => state.user?.role);
  // Figma Klinik akışı (K1–K11): kurumsal hesaplar için Bugün · İlanlarım · Adaylar · Mesajlar · Profil.
  const isEmployer = role ? (EMPLOYER_ROLES as readonly string[]).includes(role) : false;
  // dentsocia://profile/<id> (CV karekodu) → herkese açık profil modalı.
  const [linkedProfileId, setLinkedProfileId] = useState<string | null>(null);
  useInboxSync();
  const requestOpenThread = useInboxStore((s) => s.requestOpenThread);
  useEffect(() => {
    Linking.getInitialURL()
      .then((url) => {
        const id = parseProfileLink(url);
        if (id) setLinkedProfileId(id);
        const threadId = parseThreadLink(url);
        if (threadId) requestOpenThread(threadId);
      })
      .catch(() => undefined);
    const subscription = Linking.addEventListener("url", ({ url }) => {
      const id = parseProfileLink(url);
      if (id) setLinkedProfileId(id);
      const threadId = parseThreadLink(url);
      if (threadId) requestOpenThread(threadId);
    });
    return () => subscription.remove();
  }, [requestOpenThread]);
  return (
    <>
    <OnboardingSetupModal />
    <UserProfileModal visible={linkedProfileId !== null} userId={linkedProfileId} onClose={() => setLinkedProfileId(null)} />
    <Tab.Navigator
      initialRouteName="Today"
      tabBar={renderTabBar}
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: styles.headerTitle,
        headerShadowVisible: false,
        sceneStyleInterpolator: slideSceneInterpolator,
        transitionSpec: { animation: "timing", config: { duration: 280, easing: Easing.out(Easing.cubic) } },
      }}
    >
      <Tab.Screen
        name="Today"
        component={isEmployer ? ClinicTodayScreen : AnnouncementFeedScreen}
        options={{ title: "Bugün", tabBarIcon: TodayIcon, headerShown: false }}
      />
      <Tab.Screen
        name="Jobs"
        component={isEmployer ? ClinicJobsScreen : CareerScreen}
        options={{ title: isEmployer ? "İlanlarım" : "İlanlar", tabBarIcon: JobsIcon, headerShown: false }}
      />
      <Tab.Screen
        name="Flow"
        component={isEmployer ? ClinicApplicantsScreen : FeedScreen}
        options={{ title: isEmployer ? "Adaylar" : "Akış", tabBarIcon: isEmployer ? CandidatesIcon : FlowIcon, headerShown: false }}
      />
      <Tab.Screen name="Messages" component={MessagesScreen} options={{ title: "Mesajlar", tabBarIcon: MessagesIcon, headerShown: false }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: "Profil", tabBarIcon: ProfileIcon, headerShown: false }} />
      <Tab.Screen name="Create" component={CreateCaseScreen} options={{ title: "Vaka Paylaş", tabBarButton: () => null, headerShown: false }} />
    </Tab.Navigator>
    </>
  );
}

const styles = StyleSheet.create({
  tabBadge: { position: "absolute", top: -4, right: -10, minWidth: 16, height: 16, borderRadius: 8, borderWidth: 1.5, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  tabBadgeText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  // Çubuk içeriğin üstünde yüzer: arkasında dolgu/arka plan yok, yalnızca yuvarlak çubuk görünür.
  tabBarWrap: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 6 },
  pill: { position: "absolute", top: BAR_PADDING, bottom: BAR_PADDING, left: 0, borderRadius: 24 },
  tabBar: {
    flexDirection: "row",
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    padding: BAR_PADDING,
    gap: BAR_GAP,
  },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 8 },
  tabLabel: { fontSize: 10, fontWeight: typography.weights.medium },
  tabLabelActive: { fontWeight: typography.weights.semibold },
  createButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
});
