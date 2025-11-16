import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";

interface FormInputProps extends TextInputProps {
  label: string;
  error?: string;
  value: string;
  onChangeText: (text: string) => void;
}

export function FormInput({
  label,
  error,
  value,
  onChangeText,
  ...props
}: FormInputProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const [showPassword, setShowPassword] = useState(false);

  // Check if this is a password input
  const isPasswordInput = props.secureTextEntry === true;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.inputContainer}>
        <TextInput
          style={[
            styles.input,
            isPasswordInput && styles.inputWithIcon,
            {
              backgroundColor: colorScheme === "dark" ? "#1f2326" : "#f5f5f5",
              color: colors.text,
              borderColor: error ? "#ef4444" : "transparent",
            },
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={colorScheme === "dark" ? "#666" : "#999"}
          {...props}
          secureTextEntry={isPasswordInput && !showPassword}
        />
        {isPasswordInput && (
          <TouchableOpacity
            style={styles.eyeIconButton}
            onPress={() => setShowPassword(!showPassword)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={showPassword ? "eye-off" : "eye"}
              size={22}
              color={colorScheme === "dark" ? "#999" : "#666"}
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  inputContainer: {
    position: "relative",
  },
  input: {
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 2,
  },
  inputWithIcon: {
    paddingRight: 50,
  },
  eyeIconButton: {
    position: "absolute",
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    width: 40,
    height: 50,
  },
  errorText: {
    color: "#ef4444",
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
});
