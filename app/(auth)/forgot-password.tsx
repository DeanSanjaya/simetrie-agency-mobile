import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, MailCheck } from "lucide-react-native";
import { authApi, getApiErrorMessage } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const schema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
});

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const colors = useTheme();
  const showToast = useToastStore((s) => s.showToast);
  const [sent, setSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: { email: string }) => {
    try {
      await authApi.forgotPassword(values.email);
      setSent(true);
      showToast("Link reset password telah dikirim ke email Anda.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <ScreenContainer scroll keyboardAware edges={["top", "bottom"]}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <ArrowLeft size={18} color={colors.text} />
        <Text style={[styles.backText, { color: colors.text }]}>
          Kembali ke Login
        </Text>
      </Pressable>

      <View style={styles.brandHeader}>
        <Image
          source={require("../../assets/logo.webp")}
          style={styles.logo}
          contentFit="contain"
        />
        <Text style={[styles.brandName, { color: colors.text }]}>Simetrie</Text>
      </View>

      <Text style={[styles.title, { color: colors.text }]}>Lupa Password</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        Masukkan email terdaftar untuk menerima tautan pengaturan ulang password.
      </Text>

      <Card>
        {sent ? (
          <View style={styles.sentBox}>
            <MailCheck size={36} color={colors.success} />
            <Text style={[styles.sentTitle, { color: colors.text }]}>
              Email Terkirim
            </Text>
            <Text style={[styles.sentDesc, { color: colors.textMuted }]}>
              Silakan periksa kotak masuk atau folder spam email Anda untuk melanjutkan reset password.
            </Text>
            <Button
              title="Kembali ke Login"
              onPress={() => router.replace("/(auth)/login")}
              fullWidth
            />
          </View>
        ) : (
          <>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email Terdaftar"
                  placeholder="nama@agency.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.email?.message}
                />
              )}
            />
            <Button
              title="Kirim Link Reset"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              fullWidth
            />
          </>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 20,
  },
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  logo: { width: 28, height: 28 },
  brandName: { fontSize: 17, fontWeight: "800" },
  backText: { fontSize: 14, fontWeight: "600" },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 8 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 20 },
  sentBox: { alignItems: "center", gap: 10, paddingVertical: 12 },
  sentTitle: { fontSize: 17, fontWeight: "700" },
  sentDesc: { fontSize: 13, textAlign: "center", lineHeight: 19, marginBottom: 8 },
});
