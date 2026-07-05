import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { View, ActivityIndicator, Platform } from 'react-native';

import Login from './app/screens/login';
import Dashboard from './app/screens/Dashboard';
import CreateBusiness from './app/screens/CreateBusiness';
import Employees from './app/screens/Employees';
import Schedule from './app/screens/Schedule';
import TimeClock from './app/screens/TimeClock';
import ShiftRequests from './app/screens/ShiftRequests';
import Notifications from './app/screens/Notifications';
import ProfileSettings from './app/screens/ProfileSettings';
import MyAvailability from './app/screens/MyAvailability';
import ViewSchedule from './app/screens/ViewSchedule';
import SubscriptionScreen from './app/screens/SubscriptionScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    ...MaterialIcons.font,
  });

  // On web, font loading can be slow or fail (ad-blockers / network hiccups).
  // Don't block the whole app on icons/fonts.
  if (!fontsLoaded && Platform.OS !== 'web') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0B1020' }}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Dashboard" component={Dashboard} />
        <Stack.Screen name="CreateBusiness" component={CreateBusiness} />
        <Stack.Screen name="Employees" component={Employees} />
        <Stack.Screen name="Schedule" component={Schedule} />
        <Stack.Screen name="TimeClock" component={TimeClock} />
        <Stack.Screen name="ShiftRequests" component={ShiftRequests} />
        <Stack.Screen name="Notifications" component={Notifications} />
        <Stack.Screen name="ProfileSettings" component={ProfileSettings} />
        <Stack.Screen name="MyAvailability" component={MyAvailability} />
        <Stack.Screen name="ViewSchedule" component={ViewSchedule} />
        <Stack.Screen name="SubscriptionScreen" component={SubscriptionScreen} />
      </Stack.Navigator>
      <StatusBar style="auto" />
    </NavigationContainer>
  );
}
