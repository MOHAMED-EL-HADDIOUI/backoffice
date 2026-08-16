import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme, type ThemePreference } from "@/contexts/ThemeContext";
import { CheckCircle2, LogIn, LogOut, Monitor, Moon, Sun } from "lucide-react";

export default function Settings() {
  const { user, logout, loading } = useAuth();
  const { theme, setTheme } = useTheme();
  const { locale, setLocale, t } = useLanguage();

  const themeOptions: Array<{
    value: ThemePreference;
    label: string;
    icon: typeof Sun;
  }> = [
    { value: "light", label: t("light"), icon: Sun },
    { value: "dark", label: t("dark"), icon: Moon },
    { value: "system", label: t("system"), icon: Monitor },
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-7">
      <header>
        <p className="section-kicker">SMB Back Office / Workspace</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.045em]">
          {t("settings")}
        </h1>
        <p className="mt-2 text-muted-foreground">{t("settingsDescription")}</p>
      </header>

      <section aria-labelledby="account-heading">
        <Card className="surface-lift border-border/70 bg-card/90">
          <CardHeader>
            <CardTitle id="account-heading">{t("accountTitle")}</CardTitle>
            <CardDescription>{t("accountDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-accent/30 p-4">
              <div className="min-w-0">
                <p className="font-medium">{user?.name ?? t("offlineUser")}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {user?.email ?? t("noActiveSession")}
                </p>
              </div>
              <Badge
                variant={user ? "secondary" : "outline"}
                className="gap-1.5"
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                {user ? t("connected") : t("inactiveSession")}
              </Badge>
            </div>
            {user ? (
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => void logout()}
                disabled={loading}
              >
                <LogOut className="size-4" aria-hidden="true" />
                {t("signOut")}
              </Button>
            ) : (
              <Button className="gap-2" onClick={() => startLogin()}>
                <LogIn className="size-4" aria-hidden="true" />
                {t("signIn")}
              </Button>
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="appearance-heading">
        <Card className="surface-lift border-border/70 bg-card/90">
          <CardHeader>
            <CardTitle id="appearance-heading">
              {t("appearanceTitle")}
            </CardTitle>
            <CardDescription>{t("appearanceDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="theme-preference">{t("theme")}</Label>
            <Select
              value={theme}
              onValueChange={value => setTheme(value as ThemePreference)}
            >
              <SelectTrigger
                id="theme-preference"
                className="mt-2 max-w-sm"
                aria-label={t("theme")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {themeOptions.map(({ value, label, icon: Icon }) => (
                  <SelectItem key={value} value={value}>
                    <span className="flex items-center gap-2">
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="language-heading">
        <Card className="surface-lift border-border/70 bg-card/90">
          <CardHeader>
            <CardTitle id="language-heading">{t("language")}</CardTitle>
            <CardDescription>{t("languageDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="language-preference">{t("language")}</Label>
            <Select
              value={locale}
              onValueChange={value => setLocale(value as "fr" | "en" | "ar")}
            >
              <SelectTrigger
                id="language-preference"
                className="mt-2 max-w-sm"
                aria-label={t("language")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ar">العربية</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </section>
      <Separator />
      <p className="text-xs leading-6 text-muted-foreground">
        {t("localPreferences")}
      </p>
    </div>
  );
}
