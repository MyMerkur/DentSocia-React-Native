import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  DrawerActions,
  useIsFocused,
  useNavigation,
} from '@react-navigation/native';
import {
  House,
  Compass,
  Briefcase,
  User,
  Menu,
  MessageSquare,
  Plus,
} from 'lucide-react-native';
import { fontFamilies, iconStrokeWidth } from '@dentsocia/ui-tokens';
import { FEATURE_FLAGS } from '@dentsocia/shared-constants';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { FeedScreen } from '../features/feed/screens/FeedScreen';
import { AnnouncementFeedScreen } from '../features/feed/screens/AnnouncementFeedScreen';
import { DiscoverScreen } from '../features/discover/screens/DiscoverScreen';
import { CreateCaseScreen } from '../features/cases/screens/CreateCaseScreen';
import { CareerScreen } from '../features/jobs/screens/CareerScreen';
import { NotificationsHeaderButton } from '../features/notifications/components/NotificationsHeaderButton';
import { InboxView } from '../features/inbox/components/InboxView';
import { useTheme } from '../store/useThemeStore';

export type MainTabParamList = {
  Feed: undefined;
  Hubs: undefined;
  Create: undefined;
  Career: undefined;
  Inbox: undefined;
  Profile: undefined;
};
const Tab = createBottomTabNavigator<MainTabParamList>();
const FeedStack = createNativeStackNavigator();
function SidebarToggle() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Menü"
      style={styles.menu}
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
    >
      <Menu
        size={23}
        color={colors.textPrimary}
        strokeWidth={iconStrokeWidth}
      />
    </TouchableOpacity>
  );
}
function FeedTitle() {
  const { colors } = useTheme();
  return (
    <Text style={[styles.wordmark, { color: colors.textPrimary }]}>
      dentsocia<Text style={{ color: colors.accentBlue }}>.</Text>
    </Text>
  );
}
function FeedActions() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  return (
    <View style={styles.headerActions}>
      {!FEATURE_FLAGS.socialFeed ? (
        <TouchableOpacity
          accessibilityLabel="Vaka paylaş"
          style={styles.menu}
          onPress={() => navigation.navigate('Create' as never)}
        >
          <Plus size={23} color={colors.accentBlue} />
        </TouchableOpacity>
      ) : null}
      <NotificationsHeaderButton />
    </View>
  );
}
function FeedPages() {
  const { colors } = useTheme();
  return (
    <FeedStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fontFamilies.bold, fontSize: 16 },
      }}
    >
      <FeedStack.Screen
        name="FeedHome"
        component={
          FEATURE_FLAGS.socialFeed ? FeedScreen : AnnouncementFeedScreen
        }
        options={{
          headerTitle: FeedTitle,
          headerLeft: SidebarToggle,
          headerRight: FeedActions,
        }}
      />
      <FeedStack.Screen
        name="Create"
        component={CreateCaseScreen}
        options={{ title: 'Vaka paylaş' }}
      />
    </FeedStack.Navigator>
  );
}
function MessagesPage() {
  const focused = useIsFocused();
  const { colors } = useTheme();
  return (
    <View style={[styles.inbox, { backgroundColor: colors.surface }]}>
      <InboxView active={focused} />
    </View>
  );
}
function makeTabIcon(Icon: typeof House) {
  return function TabIcon({ color, size }: { color: string; size: number }) {
    return <Icon color={color} size={size} strokeWidth={iconStrokeWidth} />;
  };
}
const tabIcons = {
  Feed: makeTabIcon(House),
  Career: makeTabIcon(Briefcase),
  Hubs: makeTabIcon(Compass),
  Inbox: makeTabIcon(MessageSquare),
  Profile: makeTabIcon(User),
};
export function MainTabNavigator() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fontFamilies.bold, fontSize: 16 },
        headerLeft: SidebarToggle,
        tabBarActiveTintColor: colors.accentBlue,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          elevation: 0,
        },
        tabBarLabelStyle: { fontFamily: fontFamilies.semibold, fontSize: 10 },
        tabBarIcon: tabIcons[route.name as keyof typeof tabIcons],
      })}
    >
      <Tab.Screen
        name="Feed"
        component={FeedPages}
        options={{ title: 'Akış', headerShown: false }}
      />
      <Tab.Screen
        name="Career"
        component={CareerScreen}
        options={{ title: 'Kariyer' }}
      />
      <Tab.Screen
        name="Hubs"
        component={DiscoverScreen}
        options={{ title: 'Keşfet' }}
      />
      <Tab.Screen
        name="Inbox"
        component={MessagesPage}
        options={{ title: 'Mesajlar' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profil' }}
      />
    </Tab.Navigator>
  );
}
const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  menu: { padding: 10, marginLeft: 8 },
  wordmark: { fontFamily: fontFamilies.bold, fontSize: 24, letterSpacing: -1 },
  inbox: { flex: 1, paddingHorizontal: 20, paddingTop: 8 },
});
