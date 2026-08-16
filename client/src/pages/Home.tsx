import { AIChatBox, type Message } from "@/components/AIChatBox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { parseBankCsv } from "../../../shared/bankCsv";
import { toast } from "sonner";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useLocation } from "wouter";
import {
  buildClientExportRows,
  buildClientPdfLines,
  toSafeSpreadsheetCell,
  type ClientExportColumn,
} from "../../../shared/clientExport";
import {
  buildTransactionCsv,
  buildTransactionExportRows,
  type TransactionExportColumn,
} from "../../../shared/transactionsCsv";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Download,
  FileText,
  Save,
  Mail,
  Pencil,
  Plus,
  Trash2,
  Search,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
  Loader2,
  WalletCards,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const emptyRevenueData: Array<{
  month: string;
  revenue: number;
  expenses: number;
}> = [];
const revenueData = emptyRevenueData;
const MAX_CSV_BYTES = 10 * 1024 * 1024;

type Locale = "fr" | "en" | "ar";
const toBcp47 = (locale: Locale) =>
  locale === "fr" ? "fr-FR" : locale === "en" ? "en-US" : "ar";

const clientStatusKey = {
  active: "activeStatus",
  lead: "leadStatus",
  inactive: "inactiveStatus",
} as const;
const clientStatusTone = {
  active: "success",
  lead: "info",
  inactive: "neutral",
} as const;
const documentStatusKey = {
  draft: "draftStatus",
  sent: "sentStatus",
  paid: "paidStatus",
  overdue: "overdueStatus",
} as const;
const documentStatusTone = {
  paid: "success",
  overdue: "danger",
  sent: "info",
  draft: "neutral",
} as const;

type ConfirmState =
  | { kind: "client"; id: number }
  | { kind: "interaction"; id: number }
  | { kind: "document"; id: number; number: string }
  | { kind: "appointment"; id: number; title: string }
  | null;

function useClientExportColumns(): ClientExportColumn[] {
  const { t } = useLanguage();
  return [
    { key: "name", label: t("columnName") },
    { key: "company", label: t("columnCompany") },
    { key: "email", label: t("columnEmail") },
    { key: "phone", label: t("columnPhone") },
    { key: "status", label: t("columnStatus") },
  ];
}

const statusStyles = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-blue-200 bg-blue-50 text-blue-700",
  neutral: "border-border bg-secondary text-muted-foreground",
};

function StatusBadge({
  tone,
  children,
}: {
  tone: keyof typeof statusStyles;
  children: React.ReactNode;
}) {
  return (
    <Badge variant="outline" className={`font-medium ${statusStyles[tone]}`}>
      {children}
    </Badge>
  );
}

function SectionHeading({
  title,
  href,
  action,
}: {
  title: string;
  href?: string;
  action: string;
}) {
  const { t } = useLanguage();
  const [, navigate] = useLocation();
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <button
        type="button"
        onClick={href ? () => navigate(href) : undefined}
        aria-label={href ? action : `${action} ${t("actionComingSoon")}`}
        className={`inline-flex items-center text-xs font-medium transition ${
          href
            ? "text-teal-700 hover:text-teal-600"
            : "cursor-default text-muted-foreground/70"
        }`}
      >
        {action}
        <ChevronRight className="ms-1 size-3.5" />
      </button>
    </div>
  );
}

function Dashboard() {
  const { t, locale } = useLanguage();
  const [dashboardPeriod, setDashboardPeriod] = useState<
    "7d" | "30d" | "90d" | "12m" | "all" | "custom"
  >("30d");
  const [dashboardFrom, setDashboardFrom] = useState("");
  const [dashboardTo, setDashboardTo] = useState("");
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const dashboardInput = useMemo(() => {
    if (dashboardPeriod === "all") return {};
    if (dashboardPeriod === "custom") {
      if (!dashboardFrom || !dashboardTo || dashboardTo < dashboardFrom)
        return undefined;
      return {
        from: new Date(`${dashboardFrom}T00:00:00`),
        to: new Date(`${dashboardTo}T23:59:59`),
      };
    }
    const days =
      dashboardPeriod === "7d"
        ? 7
        : dashboardPeriod === "30d"
          ? 30
          : dashboardPeriod === "90d"
            ? 90
            : 365;
    const to = new Date();
    const from = new Date(to);
    from.setDate(from.getDate() - days);
    return { from, to };
  }, [dashboardPeriod, dashboardFrom, dashboardTo]);
  const metricsQuery = trpc.dashboard.metrics.useQuery();
  const insightsQuery = trpc.dashboard.insights.useQuery(dashboardInput ?? {}, {
    enabled: dashboardInput !== undefined,
  });
  const anomaliesQuery = trpc.accounting.anomalies.useQuery();
  const upcomingQuery = trpc.appointments.list.useQuery();
  const recentDocumentsQuery = trpc.documents.list.useQuery({
    page: 1,
    pageSize: 5,
  });
  const metrics = metricsQuery.data;
  const insights = insightsQuery.data;
  const anomalies = anomaliesQuery.data;
  const now = new Date();
  const upcomingAppointments = (upcomingQuery.data ?? [])
    .filter(
      appointment =>
        appointment.status === "scheduled" &&
        new Date(appointment.startsAt) >= now
    )
    .sort(
      (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
    )
    .slice(0, 4);
  const recentDocuments = recentDocumentsQuery.data?.items ?? [];
  const localeTag = toBcp47(locale);
  const todayLabel = now.toLocaleDateString(localeTag, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const clientChart = insights
    ? [
        { name: t("activeStatus"), value: insights.clients.active },
        { name: t("leadStatus"), value: insights.clients.lead },
        { name: t("inactiveStatus"), value: insights.clients.inactive },
      ]
    : [];
  const documentChart = insights
    ? [
        { name: t("analyzedDocuments"), value: insights.documents.analyzed },
        { name: t("totalDocuments"), value: insights.documents.total },
      ]
    : [];
  const kpis = [
    {
      label: t("revenue"),
      value: metrics ? `${metrics.revenue.toLocaleString(localeTag)} €` : "—",
      icon: CircleDollarSign,
      tone: "text-emerald-600",
    },
    {
      label: t("todayAppointments"),
      value: metrics ? String(metrics.todayAppointments) : "—",
      icon: CalendarDays,
      tone: "text-blue-600",
    },
    {
      label: t("pendingInvoices"),
      value: metrics ? String(metrics.pendingInvoices) : "—",
      icon: FileText,
      tone: "text-amber-600",
    },
    {
      label: t("accountingAlerts"),
      value: metrics ? String(metrics.alerts) : "—",
      icon: AlertTriangle,
      tone: "text-red-600",
    },
  ];
  return (
    <div className="min-w-0 w-full overflow-x-hidden">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            {todayLabel}
          </p>
          <h1 className="mt-2 max-w-xl text-2xl font-semibold text-foreground">
            {t("welcome")}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {t("welcomeDescription")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setQuickActionOpen(true)}
          >
            <Plus className="ms-2 size-4" />
            {t("newAction")}
          </Button>
          <ClientCreateDialog
            hideTrigger
            open={quickActionOpen}
            onOpenChange={setQuickActionOpen}
          />
          <ClientExportActions />
        </div>
      </div>
      <Card className="mb-6 border-border/70">
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <label
            htmlFor="dashboard-period"
            className="text-xs font-medium text-muted-foreground"
          >
            {t("dashboardPeriod")}
          </label>
          <select
            id="dashboard-period"
            value={dashboardPeriod}
            onChange={event =>
              setDashboardPeriod(
                event.target.value as
                  | "7d"
                  | "30d"
                  | "90d"
                  | "12m"
                  | "all"
                  | "custom"
              )
            }
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
          >
            <option value="7d">{t("last7Days")}</option>
            <option value="30d">{t("last30Days")}</option>
            <option value="90d">{t("last90Days")}</option>
            <option value="12m">{t("last12Months")}</option>
            <option value="all">{t("allTime")}</option>
            <option value="custom">{t("customPeriod")}</option>
          </select>
          {dashboardPeriod === "custom" && (
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="dashboard-from"
                className="text-xs text-muted-foreground"
              >
                {t("fromDate")}
              </label>
              <Input
                id="dashboard-from"
                type="date"
                value={dashboardFrom}
                onChange={event => setDashboardFrom(event.target.value)}
                className="h-9 w-40"
              />
              <label
                htmlFor="dashboard-to"
                className="text-xs text-muted-foreground"
              >
                {t("toDate")}
              </label>
              <Input
                id="dashboard-to"
                type="date"
                value={dashboardTo}
                onChange={event => setDashboardTo(event.target.value)}
                className="h-9 w-40"
              />
            </div>
          )}
          {dashboardPeriod === "custom" && dashboardInput === undefined && (
            <p className="text-xs text-red-600">{t("invalidCustomPeriod")}</p>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="border-border/70">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {kpi.value}
                  </p>
                </div>
                <span className={`rounded-lg bg-secondary p-2 ${kpi.tone}`}>
                  <kpi.icon className="size-4" />
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">{t("clientStatistics")}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {insights
                ? `${insights.clients.total} ${t("clientsCountUnit")}`
                : t("loadingGeneric")}
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              {insightsQuery.isLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {t("loadingGeneric")}
                </div>
              ) : insightsQuery.isError ? (
                <div className="flex h-full items-center justify-center text-sm text-red-600">
                  {t("clientsLoadError")}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={clientChart}>
                    <CartesianGrid
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                    <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">{t("documentStatuses")}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {insights
                ? `${insights.documents.analyzed}/${insights.documents.total} ${t("analyzedDocuments").toLowerCase()}`
                : t("loadingGeneric")}
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              {insightsQuery.isLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {t("loadingGeneric")}
                </div>
              ) : insightsQuery.isError ? (
                <div className="flex h-full items-center justify-center text-sm text-red-600">
                  {t("documentsLoadError")}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={documentChart}>
                    <CartesianGrid
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                    <Bar dataKey="value" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              {t("financialPerformance")}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("revenuePeriod")}
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {emptyRevenueData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {t("noAnalytics")}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient
                        id="revenueGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#0f766e"
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="95%"
                          stopColor="#0f766e"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(value: number | string) =>
                        `${Number(value).toLocaleString(localeTag)} €`
                      }
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0f766e"
                      strokeWidth={2}
                      fill="url(#revenueGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">{t("watchlist")}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("watchlistDescription")}
            </p>
          </CardHeader>
          <CardContent>
            {anomaliesQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">
                {t("loadingAlerts")}
              </p>
            ) : anomaliesQuery.isError ? (
              <p className="text-sm text-red-600">{t("errorAlerts")}</p>
            ) : !anomalies || anomalies.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noAnomaly")}</p>
            ) : (
              <div className="space-y-3">
                {anomalies.map(alert => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50/60 p-3"
                  >
                    <AlertTriangle className="mt-0.5 size-4 text-red-600" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-red-800">
                        {alert.kind === "duplicate"
                          ? t("duplicateAlert")
                          : t("unusualAmountAlert")}
                      </p>
                      <p className="mt-1 text-xs text-red-700/90">
                        {alert.message}
                      </p>
                      <p className="mt-1 text-[11px] text-red-600/70">
                        {new Date(alert.createdAt).toLocaleDateString(
                          localeTag
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="border-border/70">
          <CardContent className="pt-6">
            <SectionHeading
              title={t("upcomingAppointments")}
              href="/appointments"
              action={t("viewAgenda")}
            />
            {upcomingQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">
                {t("loadingGeneric")}
              </p>
            ) : upcomingQuery.isError ? (
              <p className="text-sm text-red-600">
                {t("appointmentsLoadError")}
              </p>
            ) : upcomingAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("noUpcomingAppointments")}
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map(appointment => (
                  <div key={appointment.id} className="flex items-center gap-3">
                    <span className="w-14 shrink-0 text-sm font-semibold text-foreground">
                      {new Date(appointment.startsAt).toLocaleTimeString(
                        localeTag,
                        { hour: "2-digit", minute: "2-digit" }
                      )}
                    </span>
                    <span
                      className="size-2 rounded-full bg-teal-500"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {appointment.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(appointment.startsAt).toLocaleDateString(
                          localeTag
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardContent className="pt-6">
            <SectionHeading
              title={t("latestDocuments")}
              href="/documents"
              action={t("viewDocuments")}
            />
            {recentDocumentsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">
                {t("loadingGeneric")}
              </p>
            ) : recentDocumentsQuery.isError ? (
              <p className="text-sm text-red-600">{t("documentsLoadError")}</p>
            ) : recentDocuments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("noDocumentsYet")}
              </p>
            ) : (
              <div className="space-y-3">
                {recentDocuments.map(doc => (
                  <div key={doc.id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {doc.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {doc.number}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {Number(doc.amount).toLocaleString(localeTag)} €
                    </span>
                    <StatusBadge
                      tone={documentStatusTone[doc.status] ?? "neutral"}
                    >
                      {t(documentStatusKey[doc.status] ?? "draftStatus")}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ClientCreateDialog(props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const { t } = useLanguage();
  const utils = trpc.useUtils();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = props.open ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    props.onOpenChange?.(next);
  };
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const createClient = trpc.clients.create.useMutation({
    onSuccess: async () => {
      await utils.clients.list.invalidate();
      await utils.dashboard.insights.invalidate();
      toast.success(t("createClient"));
      setOpen(false);
      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setNotes("");
    },
    onError: error => toast.error(error.message || t("clientFileUnavailable")),
  });
  return (
    <div>
      {!props.hideTrigger && (
        <Button
          onClick={() => setOpen(true)}
          className="w-fit bg-slate-900 text-white"
        >
          <Plus className="ms-2 size-4" />
          {t("newClientDialogTitle")}
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("newClientDialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("clientDialogDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">
              {t("clientNameLabel")}
              <Input
                value={name}
                onChange={event => setName(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              {t("companyLabel")}
              <Input
                value={company}
                onChange={event => setCompany(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              {t("emailLabel")}
              <Input
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              {t("phoneLabel")}
              <Input
                value={phone}
                onChange={event => setPhone(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">
              {t("notesLabel")}
              <Textarea
                value={notes}
                onChange={event => setNotes(event.target.value)}
                rows={3}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={() =>
                createClient.mutate({
                  name: name.trim(),
                  company: company.trim() || undefined,
                  email: email.trim() || undefined,
                  phone: phone.trim() || undefined,
                  notes: notes.trim() || undefined,
                })
              }
              disabled={createClient.isPending || name.trim().length < 2}
            >
              {createClient.isPending ? t("creatingClient") : t("createClient")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DocumentCreateDialog(props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  const utils = trpc.useUtils();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = props.open ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    props.onOpenChange?.(next);
  };
  const [kind, setKind] = useState<"quote" | "invoice">("invoice");
  const [number, setNumber] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const createDocument = trpc.documents.create.useMutation({
    onSuccess: async () => {
      await utils.documents.list.invalidate();
      await utils.dashboard.insights.invalidate();
      toast.success(t("documentCreated"));
      setOpen(false);
      setNumber("");
      setTitle("");
      setAmount("");
    },
    onError: error => toast.error(error.message || t("documentCreateError")),
  });
  const valid =
    /^\d+(\.\d{1,2})?$/.test(amount) &&
    title.trim().length > 0 &&
    number.trim().length > 0;
  return (
    <div>
      <Button
        onClick={() => setOpen(true)}
        className="w-fit bg-slate-900 text-white"
      >
        <Plus className="ms-2 size-4" />
        {t("newDocumentDialogTitle")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("newDocumentDialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("documentDialogDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">
              {t("typeLabel")}
              <select
                value={kind}
                onChange={event =>
                  setKind(event.target.value as "quote" | "invoice")
                }
                className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
              >
                <option value="invoice">{t("invoice")}</option>
                <option value="quote">{t("quote")}</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              {t("documentNumberLabel")}
              <Input
                value={number}
                onChange={event => setNumber(event.target.value)}
                placeholder={t("documentNumberPlaceholder")}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              {t("titleLabel")}
              <Input
                value={title}
                onChange={event => setTitle(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">
              {t("amountLabel")}
              <Input
                inputMode="decimal"
                value={amount}
                onChange={event => setAmount(event.target.value)}
                placeholder={t("amountPlaceholder")}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={() =>
                createDocument.mutate({
                  kind,
                  number: number.trim(),
                  title: title.trim(),
                  amount,
                })
              }
              disabled={createDocument.isPending || !valid}
            >
              {createDocument.isPending
                ? t("creatingDocument")
                : t("createDocument")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ClientExportActions() {
  const { t } = useLanguage();
  const columns = useClientExportColumns();
  const exportQuery = trpc.clients.list.useQuery({
    pageSize: 100,
    sortBy: "name",
  });
  const [exporting, setExporting] = useState<"xlsx" | "pdf" | null>(null);
  const rows = useMemo(
    () =>
      buildClientExportRows(
        (exportQuery.data?.items ?? []).map(client => ({
          id: client.id,
          name: client.name,
          company: client.company ?? "",
          email: client.email ?? "",
          phone: client.phone ?? "",
          status: client.status,
        }))
      ),
    [exportQuery.data]
  );
  const handleExport = async (format: "xlsx" | "pdf") => {
    if (rows.length === 0) {
      toast.error(t("exportNoRows"));
      return;
    }
    setExporting(format);
    try {
      if (format === "xlsx") {
        const { default: ExcelJS } = await import("exceljs");
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Clients", {
          properties: { tabColor: { argb: "2563EB" } },
        });
        worksheet.columns = columns.map(column => ({
          header: column.label,
          key: column.key,
        }));
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: "FFFFFF" } };
        headerRow.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "1E293B" },
        };
        rows.forEach(row => {
          worksheet.addRow(
            Object.fromEntries(
              columns.map(column => [
                column.key,
                toSafeSpreadsheetCell(row[column.key as keyof typeof row]),
              ])
            )
          );
        });
        worksheet.autoFilter = {
          from: "A1",
          to: `${String.fromCharCode(64 + columns.length)}1`,
        };
        worksheet.views = [{ state: "frozen", ySplit: 1 }];
        worksheet.protect("smb-backoffice-export", {
          selectLockedCells: false,
        });
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `clients-filtres-${new Date().toISOString().slice(0, 10)}.xlsx`;
        anchor.click();
        URL.revokeObjectURL(url);
      } else {
        const { default: jsPDF } = await import("jspdf");
        const doc = new jsPDF({ orientation: "landscape" });
        let y = 18;
        doc.setFontSize(14);
        doc.text("Clients", 14, y);
        y += 10;
        doc.setFontSize(9);
        rows.forEach(row => {
          if (y > 190) {
            doc.addPage();
            y = 18;
          }
          const line = buildClientPdfLines([row], columns)[0].join("  ·  ");
          doc.text(line, 14, y, { maxWidth: 260 });
          y += 8;
        });
        doc.save(
          `clients-filtres-${new Date().toISOString().slice(0, 10)}.pdf`
        );
      }
      toast.success(t("exportSuccess"));
    } catch {
      toast.error(t("exportError"));
    } finally {
      setExporting(null);
    }
  };
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => void handleExport("xlsx")}
        disabled={exporting !== null || exportQuery.isLoading}
      >
        {exporting === "xlsx" ? (
          <Loader2 className="ms-1 size-3.5 animate-spin" />
        ) : (
          <Download className="ms-1 size-3.5" />
        )}
        Excel
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => void handleExport("pdf")}
        disabled={exporting !== null || exportQuery.isLoading}
      >
        {exporting === "pdf" ? (
          <Loader2 className="ms-1 size-3.5 animate-spin" />
        ) : (
          <Download className="ms-1 size-3.5" />
        )}
        PDF
      </Button>
    </div>
  );
}

function SavedClientFilters({
  filters,
  onApply,
  onDelete,
}: {
  filters: Array<{
    id: number;
    name: string;
    search: string;
    status: string;
    hasEmail: boolean;
  }>;
  onApply: (filter: {
    search: string;
    status: string;
    hasEmail: boolean;
  }) => void;
  onDelete: (id: number) => void;
}) {
  const { t } = useLanguage();
  if (filters.length === 0) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">
        {t("savedFilters")}
      </span>
      {filters.map(filter => (
        <span
          key={filter.id}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-xs text-foreground"
        >
          <button
            type="button"
            onClick={() => onApply(filter)}
            className="font-medium hover:text-teal-700"
          >
            {filter.name}
          </button>
          <button
            type="button"
            onClick={() => onDelete(filter.id)}
            aria-label={`${t("delete")} ${filter.name}`}
            className="text-muted-foreground hover:text-red-600"
          >
            ×
          </button>
        </span>
      ))}
    </div>
  );
}

function ClientsPage() {
  const { t, locale } = useLanguage();
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [hasEmail, setHasEmail] = useState(false);
  const [aiCategory, setAiCategory] = useState("all");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [savedFilters, setSavedFilters] = useState<
    Array<{
      id: number;
      name: string;
      search: string;
      status: string;
      hasEmail: boolean;
    }>
  >([]);
  const localeTag = toBcp47(locale);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);
  const clientsQuery = trpc.clients.list.useQuery({
    query: query.trim() || undefined,
    status:
      statusFilter === "all"
        ? undefined
        : (statusFilter as "active" | "lead" | "inactive"),
    hasEmail: hasEmail || undefined,
    aiCategory: aiCategory === "all" ? undefined : aiCategory,
    sortBy: sortBy as "name" | "updatedAt",
    page,
    pageSize: 10,
  });
  const detailQuery = trpc.clients.detail.useQuery(
    { clientId: selectedId ?? 0 },
    { enabled: selectedId !== null }
  );
  const auditQuery = trpc.clients.audit.useQuery(
    { clientId: selectedId ?? 0 },
    { enabled: selectedId !== null }
  );
  const liveClients = (clientsQuery.data?.items ?? []).map(client => ({
    id: client.id,
    name: client.name,
    company: client.company ?? t("defaultClientName"),
    email: client.email,
    phone: client.phone,
    status: client.status,
    notes: client.notes,
  }));
  const detail = detailQuery.data;
  const audit = auditQuery.data;
  const updateInteraction = trpc.clients.updateInteraction.useMutation({
    onSuccess: async () => {
      await utils.clients.detail.invalidate();
      toast.success(t("interactionUpdated"));
    },
    onError: error => toast.error(error.message || t("interactionUpdateError")),
  });
  const deleteInteraction = trpc.clients.deleteInteraction.useMutation({
    onSuccess: async () => {
      await utils.clients.detail.invalidate();
      toast.success(t("interactionDeleted"));
    },
    onError: error => toast.error(error.message || t("interactionDeleteError")),
  });
  const updateClient = trpc.clients.update.useMutation({
    onSuccess: async () => {
      await utils.clients.list.invalidate();
      await utils.clients.detail.invalidate();
      toast.success(t("clientUpdated"));
    },
    onError: error => toast.error(error.message || t("clientUpdateError")),
  });
  const deleteClient = trpc.clients.delete.useMutation({
    onSuccess: async () => {
      await utils.clients.list.invalidate();
      await utils.dashboard.insights.invalidate();
      toast.success(t("clientDeleted"));
      setSelectedId(null);
    },
    onError: error => toast.error(error.message || t("clientDeleteError")),
  });
  const saveFilter = () => {
    const name = `${t("savedFilters")} ${savedFilters.length + 1}`;
    setSavedFilters(current => [
      ...current,
      {
        id: Date.now(),
        name,
        search: searchInput,
        status: statusFilter,
        hasEmail,
      },
    ]);
  };
  const confirmTitle =
    confirmState?.kind === "client"
      ? t("deleteClientConfirmTitle")
      : confirmState?.kind === "interaction"
        ? t("deleteInteractionConfirmTitle")
        : confirmState?.kind === "document"
          ? t("deleteDocumentConfirmTitle")
          : confirmState?.kind === "appointment"
            ? t("cancelAppointmentConfirmTitle")
            : "";
  const confirmDescription =
    confirmState?.kind === "client"
      ? t("deleteClientConfirmDescription")
      : confirmState?.kind === "interaction"
        ? t("deleteInteractionConfirmDescription")
        : confirmState?.kind === "document"
          ? t("deleteDocumentConfirmDescription").replace(
              "{number}",
              confirmState.number
            )
          : confirmState?.kind === "appointment"
            ? t("cancelAppointmentConfirmDescription").replace(
                "{title}",
                confirmState.title
              )
            : "";
  const runConfirm = () => {
    if (!confirmState) return;
    if (confirmState.kind === "client")
      deleteClient.mutate({ id: confirmState.id });
    else if (confirmState.kind === "interaction")
      deleteInteraction.mutate({ id: confirmState.id });
    setConfirmState(null);
  };
  const openRename = (id: number, name: string) => {
    setRenameTarget({ id, name });
    setRenameValue(name);
  };
  const saveRename = () => {
    if (!renameTarget || renameValue.trim().length < 2) return;
    updateClient.mutate({ id: renameTarget.id, name: renameValue.trim() });
    setRenameTarget(null);
  };
  return (
    <div className="min-w-0 w-full overflow-x-hidden">
      <PageIntro
        action={t("newClientDialogTitle")}
        icon={Users}
        onAction={() => setCreateOpen(true)}
      />
      <ClientCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <SavedClientFilters
        filters={savedFilters}
        onApply={filter => {
          setSearchInput(filter.search);
          setStatusFilter(filter.status);
          setHasEmail(filter.hasEmail);
        }}
        onDelete={id =>
          setSavedFilters(current => current.filter(item => item.id !== id))
        }
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label={t("searchClient")}
              value={searchInput}
              onChange={event => setSearchInput(event.target.value)}
              placeholder={t("searchClient")}
              className="ps-9"
            />
          </div>
          <select
            aria-label={t("statusLabel")}
            value={statusFilter}
            onChange={event => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
          >
            <option value="all">{t("allStatuses")}</option>
            <option value="active">{t("activeStatus")}</option>
            <option value="lead">{t("leadStatus")}</option>
            <option value="inactive">{t("inactiveStatus")}</option>
          </select>
          <select
            aria-label={t("aiCategoryFilter")}
            value={aiCategory}
            onChange={event => {
              setAiCategory(event.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
          >
            <option value="all">{t("aiCategoryFilter")}</option>
            <option value="invoice">{t("aiCategoryInvoice")}</option>
            <option value="quote">{t("aiCategoryQuote")}</option>
            <option value="payment">{t("aiCategoryPayment")}</option>
            <option value="legal">{t("aiCategoryLegal")}</option>
            <option value="other">{t("aiCategoryOther")}</option>
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={hasEmail}
              onChange={event => {
                setHasEmail(event.target.checked);
                setPage(1);
              }}
              className="size-4 rounded border-border"
            />
            {t("emailLabel")}
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t("sortClients")}
            value={sortBy}
            onChange={event => {
              setSortBy(event.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
          >
            <option value="updatedAt">{t("sortRecent")}</option>
            <option value="name">{t("sortName")}</option>
          </select>
          <Button variant="outline" size="sm" onClick={saveFilter}>
            <SlidersHorizontal className="ms-1 size-3.5" />
            {t("saveFilter")}
          </Button>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="border-border/70">
          <CardContent className="p-0">
            {clientsQuery.isLoading ? (
              <p className="p-6 text-sm text-muted-foreground">
                {t("loadingClients")}
              </p>
            ) : clientsQuery.isError ? (
              <p className="p-6 text-sm text-red-600">
                {t("clientsLoadError")}
              </p>
            ) : liveClients.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                {t("noClientResults")}
              </p>
            ) : (
              liveClients.map(client => (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => setSelectedId(client.id)}
                  className={`flex w-full items-center gap-4 border-t border-border/60 px-5 py-4 text-start transition first:border-0 hover:bg-secondary/60 ${
                    selectedId === client.id ? "bg-secondary/80" : ""
                  }`}
                >
                  <div className="flex size-10 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700">
                    {client.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {client.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {client.company} · {client.email ?? t("emailMissing")}
                    </p>
                  </div>
                  <div className="hidden text-end sm:block">
                    <p className="max-w-48 truncate text-xs text-muted-foreground">
                      {client.notes || t("noNote")}
                    </p>
                    <p className="mt-1">
                      <StatusBadge
                        tone={clientStatusTone[client.status] ?? "neutral"}
                      >
                        {t(clientStatusKey[client.status] ?? "activeStatus")}
                      </StatusBadge>
                    </p>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card className="border-border/70">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">
                  {detail ? detail.client.name : t("clientFile")}
                </CardTitle>
                {detail && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        openRename(detail.client.id, detail.client.name)
                      }
                    >
                      <Pencil className="ms-1 size-3.5" />
                      {t("edit")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() =>
                        setConfirmState({
                          kind: "client",
                          id: detail.client.id,
                        })
                      }
                    >
                      <Trash2 className="ms-1 size-3.5" />
                      {t("delete")}
                    </Button>
                  </div>
                )}
              </div>
              {detail && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {detail.client.company ?? t("companyMissing")} ·{" "}
                  {detail.client.phone ?? t("phoneMissing")} · {t("notesLabel")}{" "}
                  : {detail.client.notes || t("noNote")}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {detailQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">
                  {t("loadingClientFile")}
                </p>
              ) : detailQuery.isError ? (
                <p className="text-sm text-red-600">
                  {t("clientFileUnavailable")}
                </p>
              ) : !detail ? (
                <p className="text-sm text-muted-foreground">
                  {t("clientFileUnavailable")}
                </p>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/75">
                      {t("notesLabel")}
                    </p>
                    <p className="mt-2 text-sm text-foreground">
                      {detail.client.notes || t("noNote")}
                    </p>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/75">
                      {t("interactionsHistory")}
                    </p>
                    {detail.interactions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {t("noInteraction")}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {detail.interactions.map(interaction => (
                          <div
                            key={interaction.id}
                            className="rounded-xl border border-border/60 p-3"
                          >
                            <p className="text-sm text-foreground">
                              {interaction.summary}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {new Date(
                                interaction.happenedAt
                              ).toLocaleDateString(localeTag)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground/75">
                      {t("linkedDocuments")}
                    </p>
                    {detail.documents.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {t("noLinkedDocuments")}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {detail.documents.map(document => (
                          <div
                            key={document.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {document.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {document.kind === "quote"
                                  ? t("quote")
                                  : t("invoice")}{" "}
                                · {document.number}
                              </p>
                            </div>
                            <StatusBadge
                              tone={
                                documentStatusTone[document.status] ?? "neutral"
                              }
                            >
                              {t(
                                documentStatusKey[document.status] ??
                                  "draftStatus"
                              )}
                            </StatusBadge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          <Card className="border-border/70">
            <CardHeader>
              <CardTitle className="text-base">{t("auditLog")}</CardTitle>
            </CardHeader>
            <CardContent>
              {auditQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">
                  {t("loadingAudit")}
                </p>
              ) : auditQuery.isError ? (
                <p className="text-sm text-red-600">{t("auditLoadError")}</p>
              ) : !audit || audit.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("noAudit")}</p>
              ) : (
                <div className="space-y-2">
                  {audit.map(entry => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-border/60 p-3"
                    >
                      <p className="text-sm text-foreground">{entry.action}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleString(localeTag)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <div
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        aria-label={t("clientsPagination")}
      >
        <p className="text-xs text-muted-foreground">
          {clientsQuery.data?.total ?? 0} {t("clientsCountUnit")}
        </p>
        <div className="flex max-w-full flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(current => Math.max(1, current - 1))}
            disabled={page === 1 || clientsQuery.isLoading}
          >
            {t("previousPage")}
          </Button>
          <span className="self-center text-xs text-muted-foreground">
            {t("pageNumber")} {page}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(current => current + 1)}
            disabled={
              !clientsQuery.data ||
              page * 10 >= clientsQuery.data.total ||
              clientsQuery.isLoading
            }
          >
            {t("nextPage")}
          </Button>
        </div>
      </div>
      <Dialog
        open={renameTarget !== null}
        onOpenChange={open => !open && setRenameTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("renameClient")}</DialogTitle>
            <DialogDescription>
              {t("renameClientDescription")}
            </DialogDescription>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={event => setRenameValue(event.target.value)}
            aria-label={t("renameClient")}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={saveRename}
              disabled={updateClient.isPending || renameValue.trim().length < 2}
            >
              {updateClient.isPending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={
          confirmState?.kind === "client" ||
          confirmState?.kind === "interaction"
        }
        onOpenChange={open => !open && setConfirmState(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={runConfirm}
              className={
                confirmState?.kind === "appointment"
                  ? "bg-slate-900 text-white hover:bg-slate-700"
                  : "bg-red-600 text-white hover:bg-red-700"
              }
            >
              {confirmState?.kind === "appointment"
                ? t("confirm")
                : t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type AppointmentStatus = "scheduled" | "completed" | "cancelled";
const appointmentStatusKey: Record<AppointmentStatus, string> = {
  scheduled: "scheduledStatus",
  completed: "completedStatus",
  cancelled: "cancelledStatus",
};
const appointmentStatusTone: Record<
  AppointmentStatus,
  "success" | "info" | "neutral" | "danger"
> = {
  scheduled: "info",
  completed: "success",
  cancelled: "neutral",
};
const toLocalInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

function AppointmentCreateDialog({
  open,
  onOpenChange,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  const [internalOpen, setInternalOpen] = useState(false);
  const dialogOpen = open ?? internalOpen;
  const setDialogOpen = onOpenChange ?? setInternalOpen;
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState(() => toLocalInputValue(new Date()));
  const [endsAt, setEndsAt] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 3600000))
  );
  const utils = trpc.useUtils();
  const createAppointment = trpc.appointments.create.useMutation({
    onSuccess: async () => {
      setDialogOpen(false);
      setTitle("");
      await utils.appointments.list.invalidate();
      toast.success(t("appointmentCreated"));
    },
    onError: error => toast.error(error.message || t("appointmentCreateError")),
  });
  const valid =
    title.trim().length >= 2 &&
    Boolean(startsAt) &&
    Boolean(endsAt) &&
    new Date(endsAt) > new Date(startsAt);
  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("newAppointment")}</DialogTitle>
          <DialogDescription>{t("appointmentsDescription")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm font-medium text-foreground">
            {t("appointmentTitleLabel")}
            <Input
              value={title}
              onChange={event => setTitle(event.target.value)}
              maxLength={180}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-foreground">
              {t("appointmentStartLabel")}
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={event => setStartsAt(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-foreground">
              {t("appointmentEndLabel")}
              <Input
                type="datetime-local"
                value={endsAt}
                onChange={event => setEndsAt(event.target.value)}
              />
            </label>
          </div>
          {startsAt && endsAt && new Date(endsAt) <= new Date(startsAt) && (
            <p className="text-xs text-red-600" role="alert">
              {t("endDateAfterStart")}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>
            {t("cancel")}
          </Button>
          <Button
            disabled={!valid || createAppointment.isPending}
            onClick={() =>
              createAppointment.mutate({
                title: title.trim(),
                startsAt: new Date(startsAt),
                endsAt: new Date(endsAt),
              })
            }
          >
            {createAppointment.isPending
              ? t("creatingAppointment")
              : t("createAppointment")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AppointmentsPage() {
  const { t, locale } = useLanguage();
  const localeTag = toBcp47(locale);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const utils = trpc.useUtils();
  const appointmentsQuery = trpc.appointments.list.useQuery();
  const cancelAppointment = trpc.appointments.cancel.useMutation({
    onSuccess: async () => {
      await utils.appointments.list.invalidate();
      toast.success(t("appointmentCancelled"));
    },
    onError: error => toast.error(error.message || t("appointmentCancelError")),
  });
  const runConfirm = () => {
    if (confirmState?.kind === "appointment")
      cancelAppointment.mutate({ id: confirmState.id });
    setConfirmState(null);
  };
  const rows = appointmentsQuery.data ?? [];
  const byDay: Array<{
    day: number;
    items: Array<{
      id: number;
      title: string;
      time: string;
      status: AppointmentStatus;
    }>;
  }> = [];
  for (let index = 0; index < rows.length; index += 1) {
    const start = new Date(rows[index].startsAt);
    if (
      start.getFullYear() !== monthCursor.getFullYear() ||
      start.getMonth() !== monthCursor.getMonth()
    )
      continue;
    const day = start.getDate();
    let bucket = byDay.find(entry => entry.day === day);
    if (!bucket) {
      bucket = { day, items: [] };
      byDay.push(bucket);
    }
    bucket.items.push({
      id: rows[index].id,
      title: rows[index].title,
      time: start.toLocaleTimeString(localeTag, {
        hour: "2-digit",
        minute: "2-digit",
      }),
      status: rows[index].status as AppointmentStatus,
    });
  }
  const firstWeekday = new Date(
    monthCursor.getFullYear(),
    monthCursor.getMonth(),
    1
  ).getDay();
  const firstCellOffset = (firstWeekday + 6) % 7;
  const daysInMonth = new Date(
    monthCursor.getFullYear(),
    monthCursor.getMonth() + 1,
    0
  ).getDate();
  const cellCount = Math.ceil((firstCellOffset + daysInMonth) / 7) * 7;
  const weekdayLabels: string[] = [];
  for (let index = 0; index < 7; index += 1) {
    weekdayLabels.push(
      new Intl.DateTimeFormat(localeTag, { weekday: "narrow" }).format(
        new Date(2024, 0, index + 1)
      )
    );
  }
  const monthTitle = new Intl.DateTimeFormat(localeTag, {
    month: "long",
    year: "numeric",
  }).format(monthCursor);
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === monthCursor.getFullYear() &&
    today.getMonth() === monthCursor.getMonth();
  const selection =
    selectedDay === null
      ? null
      : (byDay.find(entry => entry.day === selectedDay) ?? {
          day: selectedDay,
          items: [],
        });
  return (
    <>
      <PageIntro
        action={t("newAppointment")}
        icon={CalendarDays}
        onAction={() => setCreateOpen(true)}
      />
      <AppointmentCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <Card className="border-border/70">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">{monthTitle}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("appointmentsMonthDescription")}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMonthCursor(
                      new Date(
                        monthCursor.getFullYear(),
                        monthCursor.getMonth(),
                        1
                      )
                    );
                    setSelectedDay(null);
                  }}
                  disabled={isCurrentMonth}
                >
                  {t("appointmentsToday")}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("previousMonth")}
                  onClick={() => {
                    setMonthCursor(
                      new Date(
                        monthCursor.getFullYear(),
                        monthCursor.getMonth() - 1,
                        1
                      )
                    );
                    setSelectedDay(null);
                  }}
                >
                  ‹
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("nextMonth")}
                  onClick={() => {
                    setMonthCursor(
                      new Date(
                        monthCursor.getFullYear(),
                        monthCursor.getMonth() + 1,
                        1
                      )
                    );
                    setSelectedDay(null);
                  }}
                >
                  ›
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {appointmentsQuery.isLoading ? (
              <p className="p-4 text-sm text-muted-foreground">
                {t("loadingAppointments")}
              </p>
            ) : appointmentsQuery.isError ? (
              <p className="p-4 text-sm text-red-600">
                {t("appointmentsLoadError")}
              </p>
            ) : (
              <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground/75">
                {weekdayLabels.map((label, index) => (
                  <span key={`${label}-${index}`} className="pb-3 font-medium">
                    {label}
                  </span>
                ))}
                {Array.from({ length: cellCount }, (_, index) => {
                  const day = index - firstCellOffset + 1;
                  if (day < 1 || day > daysInMonth) return <div key={index} />;
                  const count =
                    byDay.find(entry => entry.day === day)?.items.length ?? 0;
                  const isToday = isCurrentMonth && today.getDate() === day;
                  const isSelected = selectedDay === day;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      aria-pressed={isSelected}
                      className={`min-h-16 rounded-lg border p-2 text-start transition ${isSelected ? "border-teal-300 bg-teal-50" : "border-border/60 hover:border-teal-200"}`}
                    >
                      <span
                        className={`text-xs ${isToday ? "font-bold text-teal-700" : "text-muted-foreground"}`}
                      >
                        {day}
                      </span>
                      {count > 0 && (
                        <div className="mt-2 rounded bg-teal-700 px-1 py-0.5 text-[10px] font-medium text-white">
                          {count}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              {selection
                ? `${new Intl.DateTimeFormat(localeTag, { weekday: "long", day: "numeric", month: "long" }).format(new Date(monthCursor.getFullYear(), monthCursor.getMonth(), selection.day))}`
                : t("appointmentsToday")}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("appointmentsWeekPlanning")}
            </p>
          </CardHeader>
          <CardContent className="space-y-1">
            {appointmentsQuery.isLoading ? (
              <p className="py-3 text-sm text-muted-foreground">
                {t("loadingAppointments")}
              </p>
            ) : appointmentsQuery.isError ? (
              <p className="py-3 text-sm text-red-600">
                {t("appointmentsLoadError")}
              </p>
            ) : !selection || selection.items.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">
                {t("noAppointmentsDay")}
              </p>
            ) : (
              selection.items.map(item => (
                <div
                  key={item.id}
                  className="flex gap-3 border-b border-border/60 py-3 last:border-0"
                >
                  <span className="pt-1 text-xs font-semibold text-muted-foreground">
                    {item.time}
                  </span>
                  <div className="mt-1 h-8 w-1 rounded-full bg-teal-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <div className="mt-1">
                      <StatusBadge tone={appointmentStatusTone[item.status]}>
                        {t(appointmentStatusKey[item.status])}
                      </StatusBadge>
                    </div>
                    <div className="mt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-red-600"
                        disabled={
                          cancelAppointment.isPending ||
                          item.status !== "scheduled"
                        }
                        onClick={() =>
                          setConfirmState({
                            kind: "appointment",
                            id: item.id,
                            title: item.title,
                          })
                        }
                      >
                        {t("cancel")}
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
      <AlertDialog
        open={confirmState?.kind === "appointment"}
        onOpenChange={open => !open && setConfirmState(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("cancelAppointmentConfirmTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmState?.kind === "appointment"
                ? t("cancelAppointmentConfirmDescription").replace(
                    "{title}",
                    confirmState.title
                  )
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={runConfirm}
              className="bg-slate-900 text-white hover:bg-slate-700"
            >
              {t("confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function DocumentEditDialog({
  document,
}: {
  document: {
    id: number;
    number: string;
    title: string;
    description?: string | null;
    amount: number | string;
    status: "draft" | "sent" | "paid" | "overdue";
    dueDate?: Date | string | null;
  };
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(document.title);
  const [description, setDescription] = useState(document.description ?? "");
  const [amount, setAmount] = useState(String(document.amount));
  const [status, setStatus] = useState(document.status);
  const [dueDate, setDueDate] = useState(
    document.dueDate
      ? new Date(document.dueDate).toISOString().slice(0, 10)
      : ""
  );
  const utils = trpc.useUtils();
  const update = trpc.documents.update.useMutation({
    onSuccess: async () => {
      setOpen(false);
      await utils.documents.list.invalidate();
      toast.success(t("documentUpdated"));
    },
    onError: error => toast.error(error.message || t("documentUpdateError")),
  });
  const valid = title.trim().length > 0 && /^\d+(\.\d{1,2})?$/.test(amount);
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-xs"
        onClick={() => setOpen(true)}
        aria-label={`${t("edit")} ${document.number}`}
      >
        <Pencil className="size-3" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={`edit-document-description-${document.id}`}
        >
          <DialogHeader>
            <DialogTitle>
              {t("documentEditTitle")} {document.number}
            </DialogTitle>
            <DialogDescription id={`edit-document-description-${document.id}`}>
              {t("documentEditDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-foreground">
              {t("titleLabel")}
              <Input
                value={title}
                onChange={event => setTitle(event.target.value)}
                maxLength={180}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-foreground">
              {t("descriptionLabel")}
              <Textarea
                value={description}
                onChange={event => setDescription(event.target.value)}
                maxLength={10000}
                rows={5}
                placeholder={t("descriptionPlaceholder")}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="grid gap-1 text-sm font-medium text-foreground">
                {t("amountLabel")}
                <Input
                  inputMode="decimal"
                  value={amount}
                  onChange={event => setAmount(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-foreground">
                {t("dueDateLabel")}
                <Input
                  type="date"
                  value={dueDate}
                  onChange={event => setDueDate(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-foreground">
                {t("statusLabel")}
                <select
                  value={status}
                  onChange={event =>
                    setStatus(event.target.value as typeof status)
                  }
                  className="h-10 rounded-md border border-border bg-card px-3 text-sm"
                >
                  <option value="draft">{t("draftStatus")}</option>
                  <option value="sent">{t("sentStatus")}</option>
                  <option value="paid">{t("paidStatus")}</option>
                  <option value="overdue">{t("overdueStatus")}</option>
                </select>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              disabled={update.isPending || !valid}
              onClick={() =>
                update.mutate({
                  id: document.id,
                  title: title.trim(),
                  description: description.trim() || undefined,
                  amount,
                  status,
                  dueDate: dueDate ? new Date(`${dueDate}T00:00:00`) : null,
                })
              }
            >
              {update.isPending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DocumentAnalysisPanel({
  documentId,
  title,
  number,
  description,
  amount,
  dueDate,
}: {
  documentId: number;
  title: string;
  number: string;
  description?: string | null;
  amount: string;
  dueDate?: Date | string | null;
}) {
  const { t, locale } = useLanguage();
  const localeTag = toBcp47(locale);
  const [open, setOpen] = useState(false);
  const analysis = trpc.documents.analyze.useMutation({
    onSuccess: () => toast.success(t("analysisComplete")),
    onError: error => toast.error(error.message || t("analysisFailed")),
  });
  const saveAnalysis = trpc.documents.saveAnalysis.useMutation({
    onSuccess: () => {
      setEditingAnalysis(false);
      toast.success(t("analysisSaved"));
    },
    onError: error => toast.error(error.message || t("analysisError")),
  });
  const result = analysis.data?.analysis;
  const [editingAnalysis, setEditingAnalysis] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftReference, setDraftReference] = useState("");
  const [draftSummary, setDraftSummary] = useState("");
  const [draftCategories, setDraftCategories] = useState("");
  const [draftAmount, setDraftAmount] = useState("");
  const [draftDueDate, setDraftDueDate] = useState("");
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (result) {
      setDraftTitle(result.title);
      setDraftReference(result.reference);
      setDraftSummary(result.summary);
      setDraftCategories(result.categories.join(", "));
      setDraftAmount(result.amount === null ? "" : String(result.amount));
      setDraftDueDate(result.dueDate ?? "");
    }
  }, [result]);
  useEffect(() => {
    if (!analysis.isPending) return;
    setProgress(12);
    const timer = window.setInterval(
      () =>
        setProgress(value =>
          value >= 90 ? value : value + (value < 42 ? 15 : value < 72 ? 12 : 6)
        ),
      700
    );
    return () => window.clearInterval(timer);
  }, [analysis.isPending]);
  useEffect(() => {
    if (analysis.isSuccess) setProgress(100);
    if (analysis.isError) setProgress(0);
  }, [analysis.isSuccess, analysis.isError]);
  const run = () => {
    setProgress(8);
    analysis.mutate({ id: documentId });
  };
  const saveDraft = () => {
    if (
      !result ||
      !draftTitle.trim() ||
      !draftReference.trim() ||
      !draftSummary.trim()
    )
      return;
    saveAnalysis.mutate({
      id: documentId,
      analysis: {
        ...result,
        title: draftTitle.trim(),
        reference: draftReference.trim(),
        summary: draftSummary.trim(),
        categories: draftCategories
          .split(",")
          .map(item => item.trim())
          .filter(Boolean)
          .slice(0, 8),
        amount: draftAmount.trim() ? Number(draftAmount) : null,
        dueDate: draftDueDate.trim() || null,
      },
    });
  };
  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        variant="outline"
        className="h-7 px-2 text-xs"
        onClick={() => setOpen(true)}
        disabled={analysis.isPending}
        aria-label={t("previewDocument")}
      >
        <Sparkles className="ms-1 size-3" />
        {t("previewDocument")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {result ? t("analysisTitle") : t("previewTitle")}
            </DialogTitle>
            <DialogDescription>
              {result ? t("analysisDescription") : t("previewDescription")}
            </DialogDescription>
          </DialogHeader>
          {result ? (
            <div className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground/75">
                    {t("analysisType")}
                  </p>
                  <p className="font-medium text-foreground">
                    {result.documentType}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground/75">
                    {t("analysisReference")}
                  </p>
                  <p className="font-medium text-foreground">
                    {result.reference}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground/75">
                    {t("analysisAmount")}
                  </p>
                  <p className="font-medium text-foreground">
                    {result.amount === null
                      ? "—"
                      : `${result.amount.toLocaleString(localeTag)} ${result.currency}`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground/75">
                    {t("analysisDueDate")}
                  </p>
                  <p className="font-medium text-foreground">
                    {result.dueDate || "—"}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-muted-foreground/75">
                  {t("analysisSummary")}
                </p>
                {editingAnalysis ? (
                  <Textarea
                    value={draftSummary}
                    onChange={event => setDraftSummary(event.target.value)}
                    aria-label={t("analysisSummary")}
                    rows={4}
                  />
                ) : (
                  <p className="mt-1 text-foreground">{result.summary}</p>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs text-muted-foreground/75">
                  {t("aiCategoryFilter")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.categories.map(category => (
                    <span
                      key={category}
                      className="rounded-full bg-teal-100 px-2.5 py-1 text-xs font-medium text-teal-800"
                    >
                      {category}
                    </span>
                  ))}
                </div>
              </div>
              {editingAnalysis && (
                <div className="grid gap-3 rounded-xl border border-teal-100 bg-teal-50/50 p-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-medium text-foreground">
                    {t("titleLabel")}
                    <Input
                      value={draftTitle}
                      onChange={event => setDraftTitle(event.target.value)}
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-foreground">
                    {t("analysisReference")}
                    <Input
                      value={draftReference}
                      onChange={event => setDraftReference(event.target.value)}
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-foreground">
                    {t("analysisAmount")}
                    <Input
                      inputMode="decimal"
                      value={draftAmount}
                      onChange={event => setDraftAmount(event.target.value)}
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-foreground">
                    {t("analysisDueDate")}
                    <Input
                      value={draftDueDate}
                      onChange={event => setDraftDueDate(event.target.value)}
                      placeholder="YYYY-MM-DD"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">
                    {t("aiCategoryFilter")}
                    <Input
                      value={draftCategories}
                      onChange={event => setDraftCategories(event.target.value)}
                      placeholder="invoice, payment"
                    />
                  </label>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                {t("analysisConfidence")}: {Math.round(result.confidence * 100)}
                %
              </p>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  {t("close")}
                </Button>
                {editingAnalysis ? (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setEditingAnalysis(false)}
                    >
                      {t("cancel")}
                    </Button>
                    <Button
                      onClick={saveDraft}
                      disabled={
                        saveAnalysis.isPending ||
                        !draftTitle.trim() ||
                        !draftReference.trim() ||
                        !draftSummary.trim()
                      }
                    >
                      {saveAnalysis.isPending ? t("saving") : t("saveAnalysis")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setEditingAnalysis(true)}
                    >
                      {t("editAnalysis")}
                    </Button>
                    <Button onClick={run} disabled={analysis.isPending}>
                      {t("retryAnalysis")}
                    </Button>
                  </>
                )}
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-border/60 bg-slate-50/70 p-4">
                <p className="text-base font-semibold text-foreground">
                  {title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{number}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground/75">
                      {t("analysisAmount")}
                    </p>
                    <p className="font-medium text-foreground">{amount}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground/75">
                      {t("analysisDueDate")}
                    </p>
                    <p className="font-medium text-foreground">
                      {dueDate
                        ? new Date(dueDate).toLocaleDateString(localeTag)
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-xs text-muted-foreground/75">
                    {t("analysisSummary")}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {description || t("previewContentUnavailable")}
                  </p>
                </div>
              </div>
              {analysis.isError && (
                <div
                  className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
                  role="alert"
                >
                  {analysis.error.message || t("analysisError")}
                </div>
              )}
              {analysis.isPending && (
                <div
                  className="space-y-2 rounded-xl border border-teal-100 bg-teal-50/60 p-3"
                  role="status"
                  aria-live="polite"
                >
                  <div className="flex items-center justify-between text-sm text-teal-900">
                    <span className="flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("analysisProgress")}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-teal-100">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-[width] duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-teal-800">
                    {progress < 35
                      ? t("analysisStepPreparing")
                      : progress < 65
                        ? t("analysisStepExtracting")
                        : progress < 95
                          ? t("analysisStepValidating")
                          : t("analysisStepSaving")}
                  </p>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  {t("close")}
                </Button>
                <Button onClick={run} disabled={analysis.isPending}>
                  <Sparkles className="ms-1 size-4" />
                  {analysis.isPending
                    ? t("analyzingDocument")
                    : t("launchAnalysis")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DocumentsPage() {
  const { t, locale } = useLanguage();
  const localeTag = toBcp47(locale);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const utils = trpc.useUtils();
  const updateDocumentStatus = trpc.documents.updateStatus.useMutation({
    onSuccess: async () => {
      await utils.documents.list.invalidate();
      toast.success(t("documentStatusUpdated"));
    },
    onError: error => toast.error(error.message || t("documentStatusError")),
  });
  const deleteDocument = trpc.documents.delete.useMutation({
    onSuccess: async () => {
      await utils.documents.list.invalidate();
      toast.success(t("documentDeleted"));
    },
    onError: error => toast.error(error.message || t("documentDeleteError")),
  });
  const documentsQuery = trpc.documents.list.useQuery({
    query: query.trim() || undefined,
    page,
    pageSize: 20,
  });
  const liveDocuments =
    documentsQuery.data?.items.map(doc => ({
      id: doc.id,
      number: doc.number,
      title: doc.title,
      description: doc.description,
      dueDate: doc.dueDate,
      sourceStatus: doc.status,
      client: t("linkedClient"),
      amount: `${Number(doc.amount).toLocaleString(localeTag)} €`,
      statusKey: documentStatusKey[doc.status],
      tone: documentStatusTone[doc.status],
    })) ?? [];
  const filtered = liveDocuments.filter(
    doc => filter === "all" || doc.sourceStatus === filter
  );
  const filterOptions = [
    { value: "all", label: t("allDocuments") },
    { value: "draft", label: t("draftStatus") },
    { value: "sent", label: t("sentStatus") },
    { value: "paid", label: t("paidStatus") },
    { value: "overdue", label: t("overdueStatus") },
  ];
  const runConfirm = () => {
    if (confirmState?.kind === "document")
      deleteDocument.mutate({ id: confirmState.id });
    setConfirmState(null);
  };
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <PageIntro
        action={t("newDocument")}
        icon={FileText}
        onAction={() => setCreateOpen(true)}
      />
      <DocumentCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          aria-label={t("searchDocument")}
          value={query}
          onChange={event => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={t("realTimeSearch")}
          className="sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-2">
          {filterOptions.map(option => (
            <Button
              key={option.value}
              variant={filter === option.value ? "default" : "outline"}
              size="sm"
              aria-pressed={filter === option.value}
              onClick={() => {
                setFilter(option.value);
                setPage(1);
              }}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>
      <Card className="border-border/70">
        <CardContent className="p-0">
          <div className="hidden grid-cols-[1fr_1fr_auto_auto] gap-4 border-b border-border/60 px-5 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground/75 sm:grid">
            <span>{t("columnDocument")}</span>
            <span className="hidden sm:block">{t("columnClient")}</span>
            <span>{t("columnAmount")}</span>
            <span>{t("columnStatus")}</span>
          </div>
          {documentsQuery.isLoading ? (
            <p className="p-6 text-sm text-muted-foreground">
              {t("loadingDocuments")}
            </p>
          ) : documentsQuery.isError ? (
            <p className="p-6 text-sm text-red-600">
              {t("documentsLoadError")}
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              {t("noDocumentResults")}
            </p>
          ) : (
            filtered.map(doc => (
              <div
                key={doc.id}
                className="flex min-w-0 flex-col gap-3 border-b border-border/60 px-5 py-4 last:border-0 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {doc.title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {doc.number}
                  </p>
                </div>
                <span className="hidden text-sm text-muted-foreground sm:block">
                  {doc.client}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {doc.amount}
                </span>
                <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
                  <DocumentEditDialog
                    document={{
                      id: doc.id,
                      number: doc.number,
                      title: doc.title,
                      description: doc.description,
                      amount: doc.amount
                        .replace(/[^0-9,.-]/g, "")
                        .replace(",", "."),
                      status: doc.sourceStatus,
                      dueDate: doc.dueDate,
                    }}
                  />
                  <DocumentAnalysisPanel
                    documentId={doc.id}
                    title={doc.title}
                    number={doc.number}
                    description={doc.description}
                    amount={doc.amount}
                    dueDate={doc.dueDate}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs"
                    disabled={
                      updateDocumentStatus.isPending ||
                      doc.sourceStatus === "paid"
                    }
                    onClick={() =>
                      updateDocumentStatus.mutate({
                        id: doc.id,
                        status: doc.sourceStatus === "draft" ? "sent" : "paid",
                      })
                    }
                  >
                    {t("advance")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-red-600"
                    onClick={() =>
                      setConfirmState({
                        kind: "document",
                        id: doc.id,
                        number: doc.number,
                      })
                    }
                    aria-label={`${t("delete")} ${doc.number}`}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                  <StatusBadge tone={doc.tone}>{t(doc.statusKey)}</StatusBadge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
      <div
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        aria-label={t("documentsPagination")}
      >
        <p className="text-xs text-muted-foreground">
          {documentsQuery.data?.total ?? 0} {t("documentsCountUnit")}
        </p>
        <div className="flex max-w-full flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(current => Math.max(1, current - 1))}
            disabled={page === 1 || documentsQuery.isLoading}
          >
            {t("previousPage")}
          </Button>
          <span className="self-center text-xs text-muted-foreground">
            {t("pageNumber")} {page}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(current => current + 1)}
            disabled={
              !documentsQuery.data ||
              page * 20 >= documentsQuery.data.total ||
              documentsQuery.isLoading
            }
          >
            {t("nextPage")}
          </Button>
        </div>
      </div>
      <AlertDialog
        open={confirmState?.kind === "document"}
        onOpenChange={open => !open && setConfirmState(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("deleteDocumentConfirmTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmState?.kind === "document"
                ? t("deleteDocumentConfirmDescription").replace(
                    "{number}",
                    confirmState.number
                  )
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={runConfirm}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AccountingPage() {
  const { t, locale } = useLanguage();
  const localeTag = toBcp47(locale);
  const utils = trpc.useUtils();
  const [encoding, setEncoding] = useState<
    "utf-8" | "windows-1252" | "iso-8859-1"
  >("utf-8");
  const [importStage, setImportStage] = useState<
    "idle" | "reading" | "processing" | "success" | "error"
  >("idle");
  const [importFeedback, setImportFeedback] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const pnlQuery = trpc.accounting.weeklyPnl.useQuery();
  const txQuery = trpc.accounting.transactions.useQuery();
  const importCsv = trpc.accounting.importCsv.useMutation();
  const pnl = pnlQuery.data;
  const liveTransactions =
    txQuery.data?.map(tx => ({
      id: tx.id,
      label: tx.description,
      date: new Date(tx.transactionDate).toLocaleDateString(localeTag),
      category: tx.category ?? t("uncategorized"),
      amount: `${Number(tx.amount).toLocaleString(localeTag)} €`,
      positive: Number(tx.amount) >= 0,
    })) ?? [];
  const transactionExportColumns: TransactionExportColumn[] = [
    { key: "date", label: t("transactionsCsvDate") },
    { key: "description", label: t("transactionsCsvDescription") },
    { key: "category", label: t("transactionsCsvCategory") },
    { key: "amount", label: t("transactionsCsvAmount") },
    { key: "source", label: t("transactionsCsvSource") },
  ];
  const exportTransactionsCsv = () => {
    const rows = buildTransactionExportRows(txQuery.data ?? []);
    if (rows.length === 0) {
      toast.error(t("exportNoRows"));
      return;
    }
    try {
      const csv = buildTransactionCsv(rows, transactionExportColumns);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(t("exportSuccess"));
    } catch {
      toast.error(t("exportError"));
    }
  };
  const handleCsvFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error(t("csvNotCsv"));
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      toast.error(t("csvFileTooLarge"));
      return;
    }
    setImportStage("reading");
    setImportFeedback(t("csvImportPreparing"));
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setImportStage("processing");
        setImportFeedback(t("csvImportProcessing"));
        const bytes = new Uint8Array(reader.result as ArrayBuffer);
        const raw = new TextDecoder(encoding).decode(bytes);
        const rows = parseBankCsv(raw);
        importCsv.mutate(
          { rows },
          {
            onSuccess: result => {
              void utils.accounting.transactions.invalidate();
              void utils.accounting.weeklyPnl.invalidate();
              const message = t("csvImportSummary")
                .replace("{imported}", String(result.imported))
                .replace("{skipped}", String(result.skipped))
                .replace("{anomalies}", String(result.anomalies));
              setImportStage("success");
              setImportFeedback(message);
              toast.success(t("csvImportSuccess"));
            },
            onError: error => {
              setImportStage("error");
              setImportFeedback(error.message || t("csvImportError"));
              toast.error(error.message || t("csvImportError"));
            },
          }
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : t("csvImportError");
        setImportStage("error");
        setImportFeedback(message);
        toast.error(message);
      }
    };
    reader.onerror = () => {
      setImportStage("error");
      setImportFeedback(t("csvImportError"));
      toast.error(t("csvImportError"));
    };
    reader.readAsArrayBuffer(file);
  };
  return (
    <>
      <PageIntro
        action={t("importCsvAction")}
        icon={WalletCards}
        onAction={() =>
          document
            .getElementById("csv-import")
            ?.scrollIntoView({ behavior: "smooth", block: "center" })
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">{t("pnlWeekTitle")}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {pnlQuery.isLoading
                ? t("loadingPnl")
                : pnlQuery.isError
                  ? t("pnlUnavailable")
                  : pnl
                    ? `${pnl.net.toLocaleString(localeTag)} € ${t("netLabel")}`
                    : t("noTransactions")}{" "}
              · {t("updatedAfterImport")}
            </p>
          </CardHeader>
          <CardContent>
            <div className="mb-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">{t("revenue")}</p>
                <p className="mt-2 text-xl font-semibold text-emerald-900">
                  {pnl ? `${pnl.revenue.toLocaleString(localeTag)} €` : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-secondary p-4">
                <p className="text-xs text-muted-foreground">{t("expenses")}</p>
                <p className="mt-2 text-xl font-semibold text-foreground">
                  {pnl ? `${pnl.expenses.toLocaleString(localeTag)} €` : "—"}
                </p>
              </div>
            </div>
            <div className="h-52">
              {emptyRevenueData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {t("transactionsChartEmpty")}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="#0f766e"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="expenses"
                      fill="#cbd5e1"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
        <Card
          className={`border-dashed bg-slate-50/40 transition ${dragOver ? "border-teal-500 bg-teal-50/50" : "border-slate-300"}`}
          onDragOver={event => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={event => {
            event.preventDefault();
            setDragOver(false);
            const file = event.dataTransfer.files?.[0];
            if (file) handleCsvFile(file);
          }}
        >
          <CardContent className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Upload className="size-5" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              {t("importCsvAction")}
            </h3>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">
              {t("csvDropHint")}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <label className="text-xs font-medium text-muted-foreground">
                {t("encodingLabel")}
                <select
                  value={encoding}
                  onChange={event =>
                    setEncoding(
                      event.target.value as
                        | "utf-8"
                        | "windows-1252"
                        | "iso-8859-1"
                    )
                  }
                  className="ms-2 rounded-md border border-border bg-card px-2 py-2 text-sm text-foreground"
                >
                  <option value="utf-8">UTF-8</option>
                  <option value="windows-1252">Windows-1252</option>
                  <option value="iso-8859-1">ISO-8859-1</option>
                </select>
              </label>
              <label
                id="csv-import"
                className={`inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-white transition ${importCsv.isPending ? "cursor-wait bg-slate-500" : "cursor-pointer bg-slate-900 hover:bg-slate-700"}`}
              >
                <Upload
                  className={`ms-1 size-4 ${importCsv.isPending ? "animate-pulse" : ""}`}
                />
                {importCsv.isPending ? t("importingCsv") : t("chooseFile")}
                <input
                  className="sr-only"
                  disabled={importCsv.isPending}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={event => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    handleCsvFile(file);
                  }}
                />
              </label>
            </div>
            <div className="mt-4 w-full max-w-sm" aria-live="polite">
              {importStage !== "idle" && (
                <>
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>
                      {importStage === "reading"
                        ? t("csvImportPreparing")
                        : importStage === "processing"
                          ? t("csvImportProcessing")
                          : importStage === "success"
                            ? t("csvImportDone")
                            : t("csvImportError")}
                    </span>
                    <span>
                      {importStage === "success"
                        ? "100%"
                        : importStage === "error"
                          ? "—"
                          : "…"}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${importStage === "error" ? "w-full bg-red-500" : importStage === "success" ? "w-full bg-emerald-500" : "w-2/3 animate-pulse bg-teal-600"}`}
                    />
                  </div>
                  {importFeedback && (
                    <p
                      className={`mt-2 text-xs ${importStage === "error" ? "text-red-700" : importStage === "success" ? "text-emerald-700" : "text-muted-foreground"}`}
                    >
                      {importStage === "success" ? (
                        <CheckCircle2 className="ms-1 inline size-3.5" />
                      ) : importStage === "error" ? (
                        <AlertTriangle className="ms-1 inline size-3.5" />
                      ) : (
                        <Loader2 className="ms-1 inline size-3.5 animate-spin" />
                      )}
                      {importFeedback}
                    </p>
                  )}
                </>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground/75">
              {t("csvFooter").replace("{encoding}", encoding)}
            </p>
          </CardContent>
        </Card>
      </div>
      <Card className="mt-6 border-border/70">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">
                {t("recentTransactions")}
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("autoCategorization")}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={exportTransactionsCsv}>
              <Download className="ms-1 size-4" />
              {t("exportLabel")}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {txQuery.isLoading ? (
            <p className="p-6 text-sm text-muted-foreground">
              {t("loadingTransactions")}
            </p>
          ) : txQuery.isError ? (
            <p className="p-6 text-sm text-red-600">
              {t("transactionsLoadError")}
            </p>
          ) : liveTransactions.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              {t("noTransactionsYet")}
            </p>
          ) : (
            liveTransactions.map(tx => (
              <div
                key={tx.id}
                className="flex items-center gap-4 border-t border-border/60 px-5 py-3.5"
              >
                <div
                  className={`flex size-8 items-center justify-center rounded-lg ${tx.positive ? "bg-emerald-50 text-emerald-600" : "bg-secondary text-muted-foreground"}`}
                >
                  {tx.positive ? (
                    <ArrowUpRight className="size-4" />
                  ) : (
                    <ArrowDownRight className="size-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {tx.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {tx.date} · {tx.category}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold ${tx.positive ? "text-emerald-700" : "text-foreground"}`}
                >
                  {tx.amount}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </>
  );
}

function AssistantPage() {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: t("assistantGreeting") },
  ]);
  const [draft, setDraft] = useState("");
  const [period, setPeriod] = useState<"7d" | "30d" | "90d" | "12m" | "custom">(
    "7d"
  );
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const askBusinessData = trpc.assistant.askBusinessData.useMutation({
    onSuccess: response =>
      setMessages(current => [
        ...current,
        { role: "assistant", content: response.content },
      ]),
    onError: error =>
      setMessages(current => [
        ...current,
        {
          role: "assistant",
          content: t("assistantError").replace("{message}", error.message),
        },
      ]),
  });
  const sendToAssistant = (content: string) => {
    if (
      period === "custom" &&
      (!customFrom || !customTo || customTo < customFrom)
    ) {
      toast.error(t("invalidCustomPeriod"));
      return;
    }
    const history = messages.filter(
      (message): message is Extract<Message, { role: "user" | "assistant" }> =>
        message.role !== "system"
    );
    const nextMessages = [...history, { role: "user" as const, content }];
    setMessages(nextMessages);
    askBusinessData.mutate({
      question: content,
      period,
      from:
        period === "custom" && customFrom
          ? new Date(`${customFrom}T00:00:00`)
          : undefined,
      to:
        period === "custom" && customTo
          ? new Date(`${customTo}T23:59:59`)
          : undefined,
      messages: nextMessages,
    });
  };
  const periodOptions = [
    { value: "7d", label: t("periodDays7") },
    { value: "30d", label: t("periodDays30") },
    { value: "90d", label: t("periodDays90") },
    { value: "12m", label: t("periodMonths12") },
    { value: "custom", label: t("customPeriod") },
  ] as const;
  const periodPromptSegment =
    period === "7d"
      ? t("periodDays7")
      : period === "30d"
        ? t("periodDays30")
        : period === "90d"
          ? t("periodDays90")
          : period === "12m"
            ? t("periodMonths12")
            : t("customPeriod");
  const suggestedPrompts = [
    t("suggestedPrompt1").replace("{period}", periodPromptSegment),
    t("suggestedPrompt2"),
    t("suggestedPrompt3"),
    t("suggestedPrompt4"),
  ];
  return (
    <>
      <PageIntro action={t("newConversation")} icon={Sparkles} />
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
        <span className="me-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/75">
          {t("analyzedPeriod")}
        </span>
        {periodOptions.map(option => (
          <Button
            key={option.value}
            size="sm"
            variant={period === option.value ? "default" : "outline"}
            aria-pressed={period === option.value}
            onClick={() => setPeriod(option.value)}
          >
            {option.label}
          </Button>
        ))}
        {period === "custom" && (
          <div className="flex w-full flex-wrap gap-2 pt-2">
            <label className="text-xs text-muted-foreground">
              {t("fromDate")}
              <input
                type="date"
                value={customFrom}
                onChange={event => setCustomFrom(event.target.value)}
                className="ms-2 rounded-md border border-border px-2 py-1 text-sm text-foreground"
              />
            </label>
            <label className="text-xs text-muted-foreground">
              {t("toDate")}
              <input
                type="date"
                value={customTo}
                onChange={event => setCustomTo(event.target.value)}
                className="ms-2 rounded-md border border-border px-2 py-1 text-sm text-foreground"
              />
            </label>
            {customFrom && customTo && customTo < customFrom && (
              <span className="self-center text-xs text-red-600">
                {t("endDateAfterStart")}
              </span>
            )}
          </div>
        )}
        <span className="ms-auto text-xs text-muted-foreground">
          {t("periodApplied")}
        </span>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <AIChatBox
          messages={messages}
          onSendMessage={sendToAssistant}
          isLoading={askBusinessData.isPending}
          height="560px"
          placeholder={t("assistantPlaceholder")}
          suggestedPrompts={suggestedPrompts}
        />
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">{t("quickDraft")}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("quickDraftDescription")}
            </p>
          </CardHeader>
          <CardContent>
            <Textarea
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder={t("draftPlaceholder")}
              className="min-h-32"
            />
            <Button
              onClick={() => draft.trim() && sendToAssistant(draft.trim())}
              disabled={!draft.trim() || askBusinessData.isPending}
              className="mt-3 w-full bg-slate-900 text-white"
            >
              <Mail className="ms-1 size-4" />
              {t("analyzeWithData")}
            </Button>
            <div className="mt-6 border-t border-border/60 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground/75">
                {t("kpiQuestions")}
              </p>
              <div className="mt-3 space-y-2">
                {[t("kpiQuestion1"), t("kpiQuestion2"), t("kpiQuestion3")].map(
                  item => (
                    <Button
                      key={item}
                      onClick={() => sendToAssistant(item)}
                      disabled={askBusinessData.isPending}
                      variant="outline"
                      className="h-auto w-full justify-between py-3 text-start text-sm font-normal"
                    >
                      {item}
                      <ChevronRight className="ms-1 size-4 text-muted-foreground/75" />
                    </Button>
                  )
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function PageIntro({
  action,
  icon: Icon,
  onAction,
}: {
  action: string;
  icon: React.ComponentType<{ className?: string }>;
  onAction?: () => void;
}) {
  const { t, locale } = useLanguage();
  const [location] = useLocation();
  const now = new Date();
  const meta =
    location === "/clients"
      ? {
          eyebrow: t("crmEyebrow"),
          title: t("crmTitle"),
          description: t("crmDescription"),
        }
      : location === "/appointments"
        ? {
            eyebrow: t("appointmentsEyebrow"),
            title: t("appointmentsTitle"),
            description: t("appointmentsDescription"),
          }
        : location === "/documents"
          ? {
              eyebrow: t("documentsEyebrow"),
              title: t("documentsTitle"),
              description: t("documentsDescription"),
            }
          : location === "/accounting"
            ? {
                eyebrow: t("accountingEyebrow"),
                title: t("accountingPageTitle"),
                description: t("accountingDescription"),
              }
            : location === "/assistant"
              ? {
                  eyebrow: t("assistantEyebrow"),
                  title: t("assistantPageTitle"),
                  description: t("assistantDescription"),
                }
              : {
                  eyebrow: now.toLocaleDateString(toBcp47(locale), {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  }),
                  title: t("welcome"),
                  description: t("welcomeDescription"),
                };
  const available = Boolean(onAction);
  return (
    <div className="mb-8 flex min-w-0 flex-col justify-between gap-4 md:flex-row md:items-end">
      <div className="min-w-0">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground/75">
          {meta.eyebrow}
        </p>
        <h1 className="break-words text-3xl font-semibold tracking-[-0.03em] text-foreground">
          {meta.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {meta.description}
        </p>
      </div>
      <Button
        onClick={onAction}
        disabled={!available}
        title={available ? undefined : t("actionComingSoon")}
        className={
          available
            ? "w-fit shrink-0 bg-slate-900 text-white"
            : "w-fit shrink-0 bg-secondary text-muted-foreground/75"
        }
      >
        <Icon className="ms-2 size-4" />
        {action}
      </Button>
    </div>
  );
}

export default function Home() {
  const [location] = useLocation();
  return (
    <div className="mx-auto w-full max-w-[1480px]">
      {location === "/" && <Dashboard />}
      {location === "/clients" && <ClientsPage />}
      {location === "/appointments" && <AppointmentsPage />}
      {location === "/documents" && <DocumentsPage />}
      {location === "/accounting" && <AccountingPage />}
      {location === "/assistant" && <AssistantPage />}
    </div>
  );
}
