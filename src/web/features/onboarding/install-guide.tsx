import {
  CheckIcon,
  EllipsisVerticalIcon,
  MonitorSmartphoneIcon,
  ShareIcon,
  SquarePlusIcon,
} from "@/web/lib/icons";
import type { IconComponent } from "@/web/lib/icons";
import { useState } from "react";

import { Segmented } from "@/web/lib/controls/segmented";

import { detectInstallPlatform } from "./install-platform";

type GuideStep = { icon: IconComponent; title: string; detail: string };

const GUIDES = {
  ios: [
    {
      icon: MonitorSmartphoneIcon,
      title: "Ouvrez le site dans Safari",
      detail: "Ou dans Chrome, qui sait aussi l’installer.",
    },
    {
      icon: ShareIcon,
      title: "Touchez ⋯ puis Partager",
      detail:
        "Le bouton ⋯ est à côté de l’adresse. Si Partager est déjà en bas de l’écran, touchez-le.",
    },
    {
      icon: SquarePlusIcon,
      title: "Sur l’écran d’accueil",
      detail:
        "Faites défiler si besoin, laissez « Ouvrir comme app web » activé, puis touchez Ajouter.",
    },
    {
      icon: CheckIcon,
      title: "Ouvrez Tutorat depuis l’icône",
      detail: "Puis autorisez les notifications quand l’app le demande.",
    },
  ],
  android: [
    {
      icon: MonitorSmartphoneIcon,
      title: "Ouvrez le site dans Chrome",
      detail: "Ou dans le navigateur de votre téléphone.",
    },
    {
      icon: EllipsisVerticalIcon,
      title: "Touchez le menu ⋮",
      detail: "En haut à droite de l’écran.",
    },
    {
      icon: SquarePlusIcon,
      title: "Installer l’application",
      detail: "Ou « Ajouter à l’écran d’accueil », puis confirmez.",
    },
    {
      icon: CheckIcon,
      title: "Ouvrez Tutorat depuis l’icône",
      detail: "Puis autorisez les notifications.",
    },
  ],
} satisfies Record<"ios" | "android", Array<GuideStep>>;

const PLATFORMS = [
  { value: "ios", label: "iPhone" },
  { value: "android", label: "Android" },
] as const;

/** Step-by-step guide to add the site to the home screen, for iPhone and Android. */
export function InstallGuide() {
  const [platform, setPlatform] = useState<"ios" | "android">(() =>
    detectInstallPlatform(navigator.userAgent) === "android" ? "android" : "ios",
  );

  return (
    <div className="flex flex-col gap-4">
      <Segmented label="Téléphone" onChange={setPlatform} options={PLATFORMS} value={platform} />
      <ol className="flex flex-col gap-3">
        {GUIDES[platform].map(({ icon: Icon, title, detail }, index) => (
          <li className="flex gap-3 rounded-xl border bg-card p-3" key={title}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">
                {index + 1}. {title}
              </span>
              <span className="text-muted-foreground text-sm">{detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
