import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Pantalla } from "@/components/layout/pantalla";
import { conNext, safeRedirect } from "@/lib/forms";
import {
  completeOnboardingAction,
  ProfileForm,
  requireProfile,
} from "@/features/profiles";

export const metadata: Metadata = {
  title: "Completa tu perfil",
};

export default async function OnboardingPage(props: PageProps<"/onboarding">) {
  const searchParams = await props.searchParams;
  const nextParam = Array.isArray(searchParams.next)
    ? searchParams.next[0]
    : searchParams.next;
  // Quien se registró para dar de alta su negocio sigue hacia allí.
  const next = safeRedirect(nextParam, "");

  const profile = await requireProfile(conNext("/onboarding", next));

  if (profile.onboarding_completed_at) {
    redirect(next || "/perfil");
  }

  return (
    <Pantalla className="mx-auto w-full max-w-md px-4 pt-5 pb-8 sm:px-6 sm:py-12">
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
            submitLabel={next ? "Continuar" : "Empezar a descubrir"}
            pendingLabel="Guardando..."
            showBio={false}
            next={next}
          />
        </CardContent>
      </Card>
    </Pantalla>
  );
}
