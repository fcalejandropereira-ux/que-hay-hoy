import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  completeOnboardingAction,
  ProfileForm,
  requireProfile,
} from "@/features/profiles";

export const metadata: Metadata = {
  title: "Completa tu perfil",
};

export default async function OnboardingPage() {
  const profile = await requireProfile("/onboarding");

  if (profile.onboarding_completed_at) {
    redirect("/perfil");
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:px-6 sm:py-12">
      <Card>
        <CardHeader>
          <CardTitle>Bienvenido</CardTitle>
          <CardDescription>
            Solo falta un paso: confirma cómo quieres que te vean.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={completeOnboardingAction}
            profile={profile}
            submitLabel="Empezar a descubrir"
            pendingLabel="Guardando..."
            showBio={false}
          />
        </CardContent>
      </Card>
    </div>
  );
}
