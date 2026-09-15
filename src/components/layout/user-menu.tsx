"use client";

import Link from "next/link";

import { KeyRoundIcon, LogOutIcon, StoreIcon, UserIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// Los componentes de cliente importan de los módulos concretos, no del
// index del feature: ese barrel reexporta código que solo existe en el
// servidor (consultas, sesión) y arrastrarlo al navegador rompe el build.
import { signOutAction } from "@/features/auth/actions";
import type { Profile } from "@/features/profiles/types";
import { initials } from "@/features/profiles/utils";

export function UserMenu({
  profile,
}: {
  profile: Pick<Profile, "display_name" | "avatar_url">;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Abrir menú de cuenta">
          <Avatar className="size-7">
            <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="text-xs">
              {initials(profile.display_name)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="truncate">
          {profile.display_name}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/perfil">
            <UserIcon aria-hidden />
            Mi perfil
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/mi-negocio">
            <StoreIcon aria-hidden />
            Mis negocios
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/actualizar-clave">
            <KeyRoundIcon aria-hidden />
            Cambiar contraseña
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <form action={signOutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOutIcon aria-hidden />
              Cerrar sesión
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
