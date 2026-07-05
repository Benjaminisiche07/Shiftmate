import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function SubscriptionScreen({ navigation, route }: any) {
  const { companyId, currentPlan } = route.params || {};
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    if (!companyId) {
      Alert.alert("Error", "Company ID not found.");
      return;
    }

    setLoading(true);
    try {
      // In a real app, this would trigger a Stripe payment flow.
      // For this demo, we'll just update the database directly.
      const companyRef = doc(db, "companies", companyId);
      await updateDoc(companyRef, {
        subscriptionStatus: 'premium',
        subscriptionPlan: 'pro_monthly'
      });

      Alert.alert("Success", "You are now subscribed to Premium!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error("Error subscribing:", error);
      Alert.alert("Error", "Failed to process subscription.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upgrade to Premium</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Ionicons name="diamond-outline" size={64} color="#4F8EF7" />
          <Text style={styles.heroTitle}>Unlock Advanced Features</Text>
          <Text style={styles.heroSubtitle}>Take your business to the next level with ShiftMate Premium.</Text>
        </View>

        <View style={styles.featuresList}>
          <FeatureItem 
            icon="stats-chart" 
            title="Labour Cost & Hours Tracking" 
            description="Track hours per employee, weekly cost estimates, and overtime risk."
          />
          <FeatureItem 
            icon="notifications" 
            title="Smart Notifications" 
            description="Notify employees about schedule updates, shift changes, and upcoming shifts."
          />
          <FeatureItem 
            icon="swap-horizontal" 
            title="Shift Swap Requests" 
            description="Allow employees to request covers and swaps with manager approval."
          />
          <FeatureItem 
            icon="globe" 
            title="Multi-location Support" 
            description="Manage multiple branches from a single account (Coming Soon)."
          />
        </View>

        <View style={styles.pricingCard}>
          <Text style={styles.planName}>Pro Plan</Text>
          <Text style={styles.price}>£29<Text style={styles.period}>/mo</Text></Text>
          <Text style={styles.billingInfo}>Billed monthly. Cancel anytime.</Text>
          
          <TouchableOpacity 
            style={styles.subscribeButton} 
            onPress={handleSubscribe}
            disabled={loading || currentPlan === 'premium'}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.subscribeButtonText}>
                {currentPlan === 'premium' ? "Current Plan" : "Subscribe Now"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureItem({ icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <View style={styles.featureItem}>
      <View style={styles.iconContainer}>
        <Ionicons name={icon} size={24} color="#4F8EF7" />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1020',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    padding: 20,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 32,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  featuresList: {
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(79, 142, 247, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 20,
  },
  pricingCard: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  planName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4F8EF7',
    marginBottom: 8,
  },
  price: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  period: {
    fontSize: 18,
    color: '#9CA3AF',
    fontWeight: 'normal',
  },
  billingInfo: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 24,
  },
  subscribeButton: {
    backgroundColor: '#4F8EF7',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  subscribeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
