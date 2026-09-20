import React from 'react';
import Renderer, {act} from 'react-test-renderer';
import {NavigationContainer, createNavigationContainerRef} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {MainTabNavigator} from '../src/navigation/MainTabNavigator';

jest.mock('../src/features/feed/screens/FeedScreen',()=>({FeedScreen:()=>null}));
jest.mock('../src/features/feed/screens/AnnouncementFeedScreen',()=>({AnnouncementFeedScreen:()=>null}));
jest.mock('../src/features/cases/screens/CreateCaseScreen',()=>({CreateCaseScreen:()=>null}));
jest.mock('../src/features/profile/screens/ProfileScreen',()=>({ProfileScreen:()=>null}));
jest.mock('../src/features/jobs/screens/CareerScreen',()=>({CareerScreen:()=>null}));
jest.mock('../src/features/discover/screens/DiscoverScreen',()=>({DiscoverScreen:()=>null}));
jest.mock('../src/features/inbox/components/InboxView',()=>({InboxView:()=>null}));
jest.mock('../src/features/notifications/components/NotificationsHeaderButton',()=>({NotificationsHeaderButton:()=>null}));

test('new tab layout keeps Create reachable in the feed stack and switches to inbox',async()=>{
 const ref=createNavigationContainerRef<any>();let tree!:Renderer.ReactTestRenderer;
 await act(async()=>{tree=Renderer.create(<SafeAreaProvider initialMetrics={{frame:{x:0,y:0,width:390,height:844},insets:{top:0,left:0,right:0,bottom:0}}}><NavigationContainer ref={ref}><MainTabNavigator/></NavigationContainer></SafeAreaProvider>);});
 expect(ref.isReady()).toBe(true);
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Feed','Career','Hubs','Inbox','Profile']);
 await act(async()=>{ref.navigate('Feed',{screen:'Create'});});
 expect(ref.getCurrentRoute()?.name).toBe('Create');
 await act(async()=>{ref.goBack();});expect(ref.getCurrentRoute()?.name).toBe('FeedHome');
 await act(async()=>{ref.navigate('Inbox');});expect(ref.getCurrentRoute()?.name).toBe('Inbox');
 await act(async()=>tree.unmount());
});
