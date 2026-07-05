import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';
import { updateProfile, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileSettings({ navigation }: any) {
  const user = auth.currentUser;
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState<string>('Loading...');
  const [companyName, setCompanyName] = useState<string>('Loading...');
  const [loading, setLoading] = useState(false);
  
  // Preferences
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [pushNotifs, setPushNotifs] = useState(true);

  useEffect(() => {
    const loadProfileData = async () => {
      if (!user?.email) return;

      try {
        const ownerQuery = query(collection(db, 'companies'), where('ownerId', '==', user.uid));
        const ownerSnap = await getDocs(ownerQuery);

        if (!ownerSnap.empty) {
            setRole('Owner');
            setCompanyName(ownerSnap.docs[0].data().name);
        } else {
            setRole('Staff'); 
            setCompanyName('ShiftMate');
        }

      } catch (error) {
        console.error("Error loading profile:", error);
        setRole('Unknown');
      }
    };

    loadProfileData();
  }, [user]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateProfile(user, { displayName });
      Alert.alert("Success", "Profile updated successfully");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email) return;
    try {
        await sendPasswordResetEmail(auth, user.email);
        Alert.alert("Email Sent", `We've sent a password reset link to ${user.email}`);
    } catch (error: any) {
        Alert.alert("Error", error.message);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const SectionHeader = ({ title }: { title: string }) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Avatar Section */}
        <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                    {displayName ? displayName.charAt(0).toUpperCase() : user?.email?.charAt(0).toUpperCase()}
                </Text>
            </View>
            <Text style={styles.emailText}>{user?.email}</Text>
            <View style={styles.badge}>
                <Text style={styles.badgeText}>{role} @ {companyName}</Text>
            </View>
        </View>

        {/* Personal Info */}
        <View style={styles.section}>
            <SectionHeader title="Personal Information" />
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                    style={styles.input}
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Enter your name"
                    placeholderTextColor="#6B7280"
                />
            </View>
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                    style={styles.input}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    placeholder="+44 7700 900000"
                    placeholderTextColor="#6B7280"
                    keyboardType="phone-pad"
                />
            </View>
            <TouchableOpacity 
                style={styles.saveButton} 
                onPress={handleUpdateProfile}
                disabled={loading}
            >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Save Changes</Text>}
            </TouchableOpacity>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
            <SectionHeader title="Notifications" />
            <View style={styles.row}>
                <View style={{flex: 1}}>
                    <Text style={styles.rowTitle}>Email Notifications</Text>
                    <Text style={styles.rowSubtitle}>Receive schedule updates via email</Text>
                </View>
                <Switch 
                    value={emailNotifs} 
                    onValueChange={setEmailNotifs}
                    trackColor={{ false: "#374151", true: "#2563EB" }}
                    thumbColor="#fff"
                />
            </View>
            <View style={[styles.row, { borderBottomWidth: 0 }]}>
                <View style={{flex: 1}}>
                    <Text style={styles.rowTitle}>Push Notifications</Text>
                    <Text style={styles.rowSubtitle}>Receive alerts on your phone</Text>
                </View>
                <Switch 
                    value={pushNotifs} 
                    onValueChange={setPushNotifs}
                    trackColor={{ false: "#374151", true: "#2563EB" }}
                    thumbColor="#fff"
                />
            </View>
        </View>

        {/* Security */}
        <View style={styles.section}>
            <SectionHeader title="Security" />
            <TouchableOpacity style={styles.actionRow} onPress={handleChangePassword}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Ionicons name="key-outline" size={20} color="#fff" style={{marginRight: 10}} />
                    <Text style={styles.actionText}>Change Password</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
        </View>

        {/* Support */}
        <View style={styles.section}>
            <SectionHeader title="Support" />
            <TouchableOpacity style={styles.actionRow} onPress={() => Alert.alert("Help", "Contact support@shiftmate.com")}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Ionicons name="help-circle-outline" size={20} color="#fff" style={{marginRight: 10}} />
                    <Text style={styles.actionText}>Help & Support</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionRow, { borderBottomWidth: 0 }]} onPress={() => Alert.alert("Info", "ShiftMate v1.0.1")}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Ionicons name="information-circle-outline" size={20} color="#fff" style={{marginRight: 10}} />
                    <Text style={styles.actionText}>About ShiftMate</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Version 1.0.1</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1020' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  backButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1F2937', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 24, marginRight: 16, borderWidth: 1, borderColor: '#374151' },
  backButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600', fontSize: 14 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  scrollContent: { padding: 20 },
  
  avatarContainer: { alignItems: 'center', marginBottom: 30 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  emailText: { color: '#9CA3AF', fontSize: 16, marginBottom: 5 },
  badge: { backgroundColor: '#1F2937', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#60A5FA', fontSize: 12, fontWeight: 'bold' },

  section: { backgroundColor: '#1F2937', borderRadius: 12, padding: 15, marginBottom: 20 },
  sectionHeader: { color: '#6B7280', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 15 },
  
  inputGroup: { marginBottom: 15 },
  label: { color: '#fff', marginBottom: 5, fontWeight: '500' },
  input: { backgroundColor: '#374151', color: '#fff', padding: 12, borderRadius: 8, fontSize: 16 },
  
  saveButton: { backgroundColor: '#2563EB', padding: 12, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: 'bold' },

  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#374151' },
  rowTitle: { color: '#fff', fontSize: 16 },
  rowSubtitle: { color: '#9CA3AF', fontSize: 12 },

  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#374151' },
  actionText: { color: '#fff', fontSize: 16 },

  signOutButton: { backgroundColor: '#DC2626', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  signOutText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  
  versionText: { color: '#4B5563', textAlign: 'center', marginBottom: 20 },
});
