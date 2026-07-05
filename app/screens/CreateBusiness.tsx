import React, { useState } from "react";
console.log('[Debug] Loaded CreateBusiness screen');
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db, auth } from "../firebaseConfig";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const CreateBusiness = ({ navigation }: any) => {
  const [businessName, setBusinessName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const createBusiness = async () => {
    const user = auth.currentUser;

    if (!user) {
      setError("You must be logged in");
      return;
    }

    if (!businessName.trim()) {
      setError("Please enter a business name");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const docRef = await addDoc(collection(db, "companies"), {
        name: businessName.trim(),
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });

      setBusinessName("");
      // alert("Business created ✅"); // Removed alert to make flow smoother
      console.log("Company ID:", docRef.id);
      // Start Onboarding Wizard
      navigation.replace("Employees", { companyId: docRef.id, onboarding: true });
    } catch (err: any) {
      setError(err.message || "Failed to create business");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.innerContainer}
      >
        <Text style={styles.title}>Create Business</Text>

        <TextInput
          style={styles.input}
          placeholder="Business Name"
          placeholderTextColor="#9CA3AF"
          value={businessName}
          onChangeText={setBusinessName}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, { opacity: loading ? 0.6 : 1 }]}
          onPress={createBusiness}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? "Creating..." : "Create"}</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default CreateBusiness;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1020",
  },
  innerContainer: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#081226",
    color: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.04)",
  },
  errorText: {
    color: "#FF6B6B",
    textAlign: "center",
    marginBottom: 12,
  },
  button: {
    backgroundColor: "#5865F2",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
