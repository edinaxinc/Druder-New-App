import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { createPortal } from "react-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { ConfirmSheet } from "@/components/confirm-sheet";
import {
  Check, Send, Eye, DollarSign, ChevronUp, ChevronDown,
  Calendar, ArrowLeft, Trash2, RefreshCw, Mail,
  MoreHorizontal, X, Route as RouteIcon, MapPin
} from "lucide-react";
import { format } from "date-fns";
import type {
  Invoice, InvoiceItem, InvoiceBranding, Client,
  RideHistory, InvoiceStatus
} from "@shared/schema";
import druderLogoUrl from "@assets/druder-logo-white.png";

function extractCity(address: string): string {
  const parts = address.split(",").map((p) => p.trim());
  return parts[0] || address;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

interface InvoiceDetailModalProps {
  open: boolean;
  onClose: () => void;
  invoice: (Invoice & { items: InvoiceItem[] }) | null;
  client?: Client;
  branding?: InvoiceBranding;
  rideHistory: RideHistory[];
  onRecordPayment: (amount: number) => void;
  onUpdateStatus: (status: InvoiceStatus) => void;
  onSendInvoice?: (toEmail: string, ccEmail?: string, subject?: string, message?: string, paymentInfo?: string) => void;
  onDeleteInvoice: () => void;
  onRegenerateInvoice: () => void;
  onRemoveItem: (itemId: string) => void;
  isRecordingPayment: boolean;
  isUpdatingStatus: boolean;
  isSendingInvoice?: boolean;
  isDeletingInvoice: boolean;
  isRegenerating: boolean;
  isRemovingItem: boolean;
}

export function InvoiceDetailModal({
  open,
  onClose,
  invoice,
  client,
  branding,
  rideHistory,
  onRecordPayment,
  onUpdateStatus,
  onSendInvoice,
  onDeleteInvoice,
  onRegenerateInvoice,
  onRemoveItem,
  isRecordingPayment,
  isUpdatingStatus,
  isSendingInvoice,
  isDeletingInvoice,
  isRegenerating,
  isRemovingItem,
}: InvoiceDetailModalProps) {
  const [invoiceView, setInvoiceView] = useState<"detail" | "pdf-preview" | "email-preview">("detail");
  const [expandedBillTo, setExpandedBillTo] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [sendToEmail, setSendToEmail] = useState("");
  const [sendCcEmail, setSendCcEmail] = useState("");
  const [sendSubject, setSendSubject] = useState("");
  const [sendMessage, setSendMessage] = useState("");
  const [sendPaymentInfo, setSendPaymentInfo] = useState("");
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const { isOnline } = useNetworkStatus();
  const prevSendingRef = useRef(false);

  useEffect(() => {
    if (prevSendingRef.current && !isSendingInvoice) {
      setInvoiceView("detail");
    }
    prevSendingRef.current = !!isSendingInvoice;
  }, [isSendingInvoice]);

  useEffect(() => {
    if (open) {
      setInvoiceView("detail");
      setExpandedBillTo(false);
      setExpandedItems(new Set());
      setShowPaymentSheet(false);
      setPaymentAmount("");
      setShowDeleteConfirm(false);
      setShowMoreMenu(false);
      setSendToEmail(client?.email || "");
      setSendCcEmail("");
      setSendSubject(`Invoice ${invoice?.invoiceNumber || ""} from ${branding?.companyName || "Druder"}`);
      setSendMessage(`Hi ${invoice?.clientName?.split(" ")[0] || "there"}, we appreciate your business. Below is your invoice. Please submit payment at your earliest convenience.`);
      setSendPaymentInfo(branding?.paymentDetails || "");
      setMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open, client?.email, invoice?.invoiceNumber, invoice?.clientName, branding?.companyName, branding?.paymentDetails]);

  const balanceDue = useMemo(() => {
    if (!invoice) return 0;
    return invoice.totalAmount - invoice.amountPaid;
  }, [invoice?.totalAmount, invoice?.amountPaid]);

  const itemsSubtotal = useMemo(() => {
    if (!invoice) return 0;
    return invoice.items.reduce((sum, item) => sum + item.amount, 0);
  }, [invoice?.items]);

  const taxAmount = useMemo(() => {
    if (!invoice) return 0;
    const diff = invoice.totalAmount - itemsSubtotal;
    return diff > 0 ? diff : 0;
  }, [invoice?.totalAmount, itemsSubtotal]);

  const handleDone = useCallback(() => {
    if (invoiceView !== "detail") {
      setInvoiceView("detail");
    } else {
      onClose();
    }
  }, [invoiceView, onClose]);

  const toggleItemExpand = useCallback((itemId: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  }, []);

  const handleRecordPayment = useCallback(() => {
    const amount = parseFloat(paymentAmount);
    if (!isNaN(amount) && amount > 0) {
      onRecordPayment(amount);
    }
  }, [paymentAmount, onRecordPayment]);

  const getStatusStep = useCallback((status: InvoiceStatus | undefined) => {
    switch (status) {
      case "paid": return 3;
      case "sent": return 1;
      case "draft":
      default: return 0;
    }
  }, []);

  const getRideForItem = useCallback(
    (item: InvoiceItem) => {
      return rideHistory.find((r) => r.id === item.rideHistoryId);
    },
    [rideHistory]
  );

  const getStatusBadgeVariant = useCallback((status: InvoiceStatus | undefined) => {
    switch (status) {
      case "paid": return "default";
      case "sent": return "secondary";
      case "draft":
      default: return "outline";
    }
  }, []);

  const getStatusLabel = useCallback((status: InvoiceStatus | undefined) => {
    switch (status) {
      case "paid": return "Paid";
      case "sent": return "Sent";
      case "draft":
      default: return "Draft";
    }
  }, []);

  if (!mounted || !invoice) return null;

  const statusStep = getStatusStep(invoice.status);
  const steps = [
    { label: "Draft", icon: Check, completed: statusStep >= 0 },
    { label: "Sent", icon: Send, completed: statusStep >= 1 },
    { label: "Opened", icon: Eye, completed: statusStep >= 2 },
    { label: "Paid", icon: DollarSign, completed: statusStep >= 3 },
  ];

  const dueDate = invoice.sentAt
    ? new Date(new Date(invoice.sentAt).getTime() + 30 * 24 * 60 * 60 * 1000)
    : new Date(new Date(invoice.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000);

  const renderDetailView = () => (
    <div className="space-y-4 px-4 pb-8">
      <Card className="rounded-[14px] p-5">
        <p className="text-2xl font-medium text-foreground" data-testid="text-invoice-client-name">
          {invoice.clientName}
        </p>
        <p className="text-sm text-muted-foreground mt-1">Amount Due</p>
        <p className="text-2xl text-foreground mt-0.5" data-testid="text-invoice-amount-due">
          {formatCurrency(balanceDue)}
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          Due {format(dueDate, "MMM dd, yyyy")}
        </p>
      </Card>

      <Card className="rounded-[14px] p-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-base font-medium text-foreground">Invoice Status</p>
          <Badge variant={getStatusBadgeVariant(invoice.status)} data-testid="badge-invoice-status">
            {getStatusLabel(invoice.status)}
          </Badge>
        </div>
        <div className="mt-5 px-2">
          <div className="flex items-center justify-between relative">
            {steps.map((step, i) => (
              <div key={step.label} className="flex flex-col items-center z-10" style={{ width: "25%" }}>
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                    step.completed
                      ? "bg-foreground border-foreground text-background"
                      : "bg-muted border-muted-foreground/30 text-muted-foreground"
                  }`}
                >
                  <step.icon className="w-4 h-4" />
                </div>
                <span className="text-xs text-muted-foreground mt-1.5">{step.label}</span>
              </div>
            ))}
            <div className="absolute top-4 left-[12.5%] right-[12.5%] h-0.5 bg-muted-foreground/20">
              <div
                className="h-full bg-foreground transition-all"
                style={{
                  width: `${Math.min(100, (statusStep / 3) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      </Card>

      {invoice.status !== "paid" && balanceDue > 0 && (
        <ActionButton
          variant="dark"
          onClick={() => {
            setPaymentAmount(balanceDue.toFixed(2));
            setShowPaymentSheet(true);
          }}
          disabled={isRecordingPayment}
          className="bg-green-600 dark:bg-[#00a63e] border-green-700 dark:border-[#008a33] text-white"
          data-testid="button-receive-payment"
        >
          <DollarSign className="w-5 h-5 mr-2" />
          Receive Payment
        </ActionButton>
      )}

      <Card className="rounded-[14px] p-5">
        <button
          className="w-full flex items-center justify-between"
          onClick={() => setExpandedBillTo(!expandedBillTo)}
          data-testid="button-toggle-bill-to"
        >
          <div className="text-left">
            <p className="text-xs text-muted-foreground">Bill to</p>
            <p className="text-base font-medium text-foreground mt-0.5">{invoice.clientName}</p>
          </div>
          {expandedBillTo ? (
            <ChevronUp className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </button>
        {expandedBillTo && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm text-foreground">{client?.email || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Billing Address</p>
              <p className="text-sm text-foreground">—</p>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Issue Date</p>
                <p className="text-sm text-foreground">
                  {format(new Date(invoice.createdAt), "MMM dd, yyyy")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Due Date</p>
                <p className="text-sm text-foreground">
                  {format(dueDate, "MMM dd, yyyy")}
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      <Card className="rounded-[14px] overflow-visible">
        {invoice.items.map((item, idx) => {
          const ride = getRideForItem(item);
          const isExpanded = expandedItems.has(item.id);
          const fromCity = item.fromAddress ? extractCity(item.fromAddress) : null;
          const toCity = item.toAddress ? extractCity(item.toAddress) : null;
          const routeLabel =
            fromCity && toCity ? `${fromCity} → ${toCity}` : item.description;

          return (
            <div
              key={item.id}
              className={idx > 0 ? "border-t border-border" : ""}
              data-testid={`line-item-${item.id}`}
            >
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {routeLabel}
                    </p>
                    {item.completedAt && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {format(new Date(item.completedAt), "MMM dd yyyy")}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {ride?.isRoundTrip && (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <RouteIcon className="w-3 h-3" />
                          Round Trip
                        </Badge>
                      )}
                      {ride?.stopsCount && ride.stopsCount > 0 && (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <MapPin className="w-3 h-3" />
                          {ride.stopsCount} Stops
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <p className="text-base font-medium text-foreground">
                      {formatCurrency(item.amount)}
                    </p>
                    {invoice.status === "draft" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => onRemoveItem(item.id)}
                        disabled={isRemovingItem}
                        data-testid={`button-remove-item-${item.id}`}
                      >
                        <X className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                </div>
                <button
                  className="flex items-center gap-1 mt-2 text-sm text-muted-foreground"
                  onClick={() => toggleItemExpand(item.id)}
                  data-testid={`button-toggle-item-${item.id}`}
                >
                  {isExpanded ? "Hide details" : "Show details"}
                  {isExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {isExpanded && (
                  <div className="mt-2 pl-1 space-y-1 text-xs text-muted-foreground">
                    {item.fromAddress && (
                      <p>From: {item.fromAddress}</p>
                    )}
                    {item.toAddress && (
                      <p>To: {item.toAddress}</p>
                    )}
                    <p>{item.description}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </Card>

      <Card className="rounded-[14px] p-5 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Subtotal</p>
          <p className="text-sm text-foreground">{formatCurrency(itemsSubtotal)}</p>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Tax</p>
          <p className="text-sm text-foreground">{formatCurrency(taxAmount)}</p>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <p className="text-base font-bold text-foreground">Total</p>
          <p className="text-base font-bold text-foreground" data-testid="text-invoice-total">
            {formatCurrency(invoice.totalAmount)}
          </p>
        </div>
      </Card>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <ActionButton
            variant="outline"
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            data-testid="button-more-actions"
          >
            <MoreHorizontal className="w-5 h-5 mr-2" />
            More
          </ActionButton>
          {showMoreMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowMoreMenu(false)}
              />
              <div className="absolute bottom-full left-0 mb-2 w-48 bg-background border border-border rounded-[14px] shadow-lg z-50 overflow-visible">
                <button
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-foreground hover-elevate rounded-t-[14px]"
                  onClick={() => {
                    onRegenerateInvoice();
                    setShowMoreMenu(false);
                  }}
                  disabled={isRegenerating}
                  data-testid="button-regenerate-invoice"
                >
                  <RefreshCw className="w-4 h-4" />
                  Regenerate
                </button>
                <button
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-foreground hover-elevate rounded-b-[14px] border-t border-border"
                  onClick={() => {
                    onUpdateStatus("draft");
                    setShowMoreMenu(false);
                  }}
                  disabled={isUpdatingStatus}
                  data-testid="button-save-draft"
                >
                  <Check className="w-4 h-4" />
                  Save as Draft
                </button>
              </div>
            </>
          )}
        </div>
        <div className="flex-1">
          <ActionButton
            variant="light"
            onClick={() => setInvoiceView("email-preview")}
            data-testid="button-preview-send"
          >
            <Send className="w-5 h-5 mr-2" />
            Preview & Send
          </ActionButton>
        </div>
      </div>

      <button
        className="w-full flex items-center justify-center gap-2 py-3 text-sm font-medium text-red-500 rounded-[14px] bg-red-500/10"
        onClick={() => setShowDeleteConfirm(true)}
        data-testid="button-delete-invoice"
      >
        <Trash2 className="w-4 h-4" />
        Delete Invoice
      </button>
    </div>
  );

  const primaryColor = branding?.primaryColor || "#3B82F6";

  const renderPdfPreview = () => (
    <div className="flex flex-col min-h-[calc(100%-56px)]">
      <div className="flex-1 px-4 pb-8">
        <div className="bg-white rounded-[14px] shadow-lg overflow-hidden">
          <div className="p-6 text-center" style={{ backgroundColor: primaryColor }}>
            {branding?.companyLogoUrl && (
              <img src={branding.companyLogoUrl} alt="Logo" className="h-12 mx-auto mb-3 object-contain" />
            )}
            <p className="text-lg font-bold text-white">
              {branding?.companyName || "Your Company"}
            </p>
            {branding?.companyAddress && (
              <p className="text-xs text-white/80 mt-1 whitespace-pre-line">{branding.companyAddress}</p>
            )}
          </div>

          <div className="p-6 space-y-5">
            <div className="flex justify-between items-start gap-4 flex-wrap">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Invoice</p>
                <p className="text-sm font-bold text-gray-900">{invoice.invoiceNumber}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Date</p>
                <p className="text-sm text-gray-900">{format(new Date(invoice.createdAt), "MMM dd, yyyy")}</p>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mt-2">Due Date</p>
                <p className="text-sm text-gray-900">{format(dueDate, "MMM dd, yyyy")}</p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-4">
              <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Bill To</p>
              <p className="text-sm font-medium text-gray-900 mt-1">{invoice.clientName}</p>
              {client?.email && (
                <p className="text-xs text-gray-500">{client.email}</p>
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="grid grid-cols-12 gap-2 text-[10px] uppercase tracking-wider font-medium text-gray-400 pb-2 border-b border-gray-200">
                <div className="col-span-5">Description</div>
                <div className="col-span-3 text-center">Date</div>
                <div className="col-span-4 text-right">Amount</div>
              </div>
              {invoice.items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 py-2.5 text-sm border-b border-gray-100 last:border-0">
                  <div className="col-span-5 text-gray-800 text-xs leading-tight">{item.description}</div>
                  <div className="col-span-3 text-center text-gray-500 text-xs">
                    {item.completedAt ? format(new Date(item.completedAt), "MM/dd/yy") : "—"}
                  </div>
                  <div className="col-span-4 text-right text-gray-900 font-medium text-xs">
                    {formatCurrency(item.amount)}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span className="text-gray-900">{formatCurrency(itemsSubtotal)}</span>
              </div>
              {taxAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Tax</span>
                  <span className="text-gray-900">{formatCurrency(taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold pt-2 border-t border-gray-200">
                <span className="text-gray-900">Total Due</span>
                <span style={{ color: primaryColor }}>{formatCurrency(invoice.totalAmount)}</span>
              </div>
              {invoice.amountPaid > 0 && (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Amount Paid</span>
                    <span className="text-green-600">-{formatCurrency(invoice.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold">
                    <span className="text-gray-900">Balance Due</span>
                    <span style={{ color: primaryColor }}>{formatCurrency(balanceDue)}</span>
                  </div>
                </>
              )}
            </div>

            {branding?.paymentDetails && (
              <div className="border-t border-gray-200 pt-4">
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-1">Payment Information</p>
                <p className="text-xs text-gray-600 whitespace-pre-line">{branding.paymentDetails}</p>
              </div>
            )}

            {branding?.invoiceNote && (
              <div className="border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-500 italic">{branding.invoiceNote}</p>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4 text-center space-y-0.5">
              {branding?.contactEmail && (
                <p className="text-xs text-gray-400">{branding.contactEmail}</p>
              )}
              {branding?.phoneNumber && (
                <p className="text-xs text-gray-400">{branding.phoneNumber}</p>
              )}
              {branding?.taxId && (
                <p className="text-xs text-gray-400">Tax ID: {branding.taxId}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEmailPreview = () => (
    <div className="flex flex-col min-h-[calc(100%-56px)]">
      <div className="flex-1 space-y-4 px-4 pb-24">
        <Card className="rounded-[14px] p-4 space-y-3">
          <div>
            <p className="text-xs text-muted-foreground mb-1">To</p>
            <ActionInput
              value={sendToEmail}
              onChange={(e) => setSendToEmail(e.target.value)}
              placeholder="Email address"
              icon={<Mail className="w-4 h-4" />}
              data-testid="input-send-to-email"
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">CC</p>
            <ActionInput
              value={sendCcEmail}
              onChange={(e) => setSendCcEmail(e.target.value)}
              placeholder="CC email (optional)"
              icon={<Mail className="w-4 h-4" />}
              data-testid="input-send-cc-email"
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Subject</p>
            <ActionInput
              value={sendSubject}
              onChange={(e) => setSendSubject(e.target.value)}
              placeholder="Email subject"
              data-testid="input-send-subject"
            />
          </div>
        </Card>

        <Card className="rounded-[14px] overflow-hidden">
          <div className="py-6 px-6 text-center border-b border-[#e5e7eb]">
            {branding?.companyLogoUrl && (
              <img src={branding.companyLogoUrl} alt="Logo" className="h-16 mx-auto mb-3 object-contain" />
            )}
            <p className="text-lg font-bold text-[#101828]">
              {branding?.companyName || "Your Company"}
            </p>
            {branding?.companyAddress && (
              <p className="text-xs text-[#6a7282] mt-1 whitespace-pre-line">{branding.companyAddress}</p>
            )}
          </div>

          <div className="bg-[#f9fafb] border-b border-[#e5e7eb] px-6 py-4">
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="text-sm text-[#6a7282]">Invoice #</p>
                <p className="text-sm font-semibold text-[#101828]">{invoice.invoiceNumber}</p>
              </div>
              <div>
                <p className="text-sm text-[#6a7282]">Date</p>
                <p className="text-sm font-semibold text-[#101828]">{format(new Date(invoice.createdAt), "MMM dd, yyyy")}</p>
              </div>
              <div>
                <p className="text-sm text-[#6a7282]">Due Date</p>
                <p className="text-sm font-semibold text-[#101828]">{format(dueDate, "MMM dd, yyyy")}</p>
              </div>
            </div>
          </div>

          <div className="px-6 pt-6 pb-2">
            <textarea
              value={sendMessage}
              onChange={(e) => setSendMessage(e.target.value)}
              className="w-full text-[15px] leading-[26px] text-[#364153] bg-transparent border border-dashed border-[#d1d5dc] rounded-[10px] p-3 resize-none focus:outline-none focus:border-[#155dfc] min-h-[80px]"
              data-testid="input-send-message"
            />
          </div>

          <div className="mx-6 my-4 bg-[#fffbeb] border-l-4 border-[#ffb900] rounded-[4px] p-4 flex items-center gap-3">
            <div className="w-6 h-6 shrink-0 flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M14 2V8H20" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p className="text-base font-semibold text-[#101828]">Please see attached PDF for detailed invoice</p>
          </div>

          <div className="mx-6 my-4 rounded-[10px] border-2 border-[#bedbff] p-6" style={{ background: "linear-gradient(120deg, #eff6ff 0%, #eef2ff 100%)" }}>
            <p className="text-sm text-[#4a5565] text-center">Total Due</p>
            <p className="text-4xl font-bold text-[#101828] text-center mt-1">{formatCurrency(balanceDue)}</p>
            <div className="mt-4 bg-[#155dfc] rounded-[10px] py-4 text-center">
              <p className="text-base font-semibold text-white">Pay Now</p>
            </div>
            <p className="text-xs text-[#6a7282] text-center mt-4">We accept</p>
            <div className="flex justify-center gap-2 mt-2 flex-wrap">
              {["Apple Pay", "MC", "VISA", "Venmo", "Discover"].map((method) => (
                <div key={method} className="bg-white border border-[#e5e7eb] rounded px-3 py-2 text-xs font-medium text-[#374151]">
                  {method}
                </div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-[#8ec5ff]">
              <div className="bg-white border-2 border-[#d1d5dc] rounded-[10px] shadow-sm p-5">
                <p className="text-lg font-bold text-[#101828] text-center mb-4">Payment Information</p>
                <textarea
                  value={sendPaymentInfo}
                  onChange={(e) => setSendPaymentInfo(e.target.value)}
                  className="w-full text-sm text-[#364153] text-center bg-transparent border border-dashed border-[#d1d5dc] rounded-[10px] p-3 resize-none focus:outline-none focus:border-[#155dfc] min-h-[80px]"
                  placeholder="Enter payment details (Zelle, check address, etc.)"
                  data-testid="input-send-payment-info"
                />
              </div>
            </div>
          </div>

          <div className="px-6 pb-4 space-y-3">
            <div>
              <p className="text-xs font-semibold text-[#364153]">Bill To:</p>
              <p className="text-xs text-[#6a7282]">{invoice.clientName}</p>
              {client?.email && <p className="text-xs text-[#6a7282]">{client.email}</p>}
            </div>
            {branding?.invoiceNote && (
              <div>
                <p className="text-xs font-semibold text-[#364153]">Payment Terms:</p>
                <p className="text-xs text-[#6a7282]">{branding.invoiceNote}</p>
              </div>
            )}
            <div className="border-t border-[#e5e7eb] pt-3 text-center space-y-1">
              {branding?.contactEmail && (
                <p className="text-xs text-[#6a7282]">
                  Questions? Contact us at <span className="text-[#155dfc]">{branding.contactEmail}</span>
                  {branding?.phoneNumber && ` or call ${branding.phoneNumber}`}
                </p>
              )}
              <p className="text-xs text-[#99a1af]">&copy; {new Date().getFullYear()} {branding?.companyName || "Your Company"}. All rights reserved.</p>
            </div>
          </div>

          <div className="px-6 py-6 text-center" style={{ background: "linear-gradient(to right, #1e2939, #101828)" }}>
            <p className="text-xs text-[#99a1af]">Invoice sent via</p>
            <img src={druderLogoUrl} alt="druder" className="h-8 mx-auto mt-2 opacity-90" />
          </div>
        </Card>
      </div>

      <div className="sticky bottom-0 bg-background border-t border-border p-4 z-[1000] space-y-2">
        {!isOnline && (
          <p className="text-xs text-amber-600 dark:text-amber-400 text-center font-medium">
            Requires an internet connection to send
          </p>
        )}
        <ActionButton
          variant="dark"
          onClick={() => {
            if (onSendInvoice && sendToEmail.trim()) {
              onSendInvoice(sendToEmail.trim(), sendCcEmail.trim() || undefined, sendSubject.trim() || undefined, sendMessage.trim() || undefined, sendPaymentInfo.trim() || undefined);
            } else {
              onUpdateStatus("sent");
              setInvoiceView("detail");
            }
          }}
          loading={isSendingInvoice || isUpdatingStatus}
          disabled={!sendToEmail.trim() || !isOnline}
          data-testid="button-send-invoice"
        >
          <Send className="w-5 h-5 mr-2" />
          Send Invoice
        </ActionButton>
      </div>
    </div>
  );

  const modalContent = (
    <>
      <div
        className={`fixed inset-0 z-[9998] bg-black/60 transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        onClick={handleDone}
      />

      <div
        className={`fixed inset-x-0 bottom-0 z-[9999] bg-background rounded-t-[20px] shadow-2xl transition-transform duration-300 ease-out ${
          visible ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ top: "24px", maxHeight: "calc(100vh - 24px)" }}
      >
        <div className="flex flex-col h-full">
          <div className="sticky top-0 z-[1000] bg-background rounded-t-[20px] border-b border-border">
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
            </div>
            <div className="flex items-center justify-between px-4 pb-3">
              <button
                className="text-base font-bold text-foreground min-w-[60px] text-left"
                onClick={handleDone}
                data-testid="button-modal-done"
              >
                {invoiceView !== "detail" ? (
                  <span className="flex items-center gap-1">
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </span>
                ) : (
                  "Done"
                )}
              </button>
              <p className="text-sm font-medium text-foreground" data-testid="text-invoice-number">
                {invoiceView === "pdf-preview" ? "PDF Preview" : invoiceView === "email-preview" ? "Email Preview" : `Invoice ${invoice.invoiceNumber}`}
              </p>
              <button
                className="text-base font-bold min-w-[60px] text-right"
                style={{ color: invoiceView === "detail" ? primaryColor : undefined }}
                onClick={() => setInvoiceView(invoiceView === "detail" ? "pdf-preview" : "detail")}
                data-testid="button-toggle-preview"
              >
                {invoiceView === "detail" ? (
                  <span className="flex items-center gap-1 justify-end">
                    <Eye className="w-4 h-4" />
                    PDF
                  </span>
                ) : "Detail"}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pt-4">
            {invoiceView === "detail" ? renderDetailView() : invoiceView === "pdf-preview" ? renderPdfPreview() : renderEmailPreview()}
          </div>
        </div>
      </div>

      {showPaymentSheet &&
        createPortal(
          <div className="fixed inset-0 z-[10000]">
            <div
              className="absolute inset-0 bg-black/60"
              onClick={() => setShowPaymentSheet(false)}
            />
            <div className="absolute bottom-0 left-0 right-0 bg-background rounded-t-2xl shadow-2xl animate-in slide-in-from-bottom duration-300">
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>
              <div className="px-6 pt-4 pb-2">
                <p className="text-xl font-bold text-foreground text-center">
                  Receive Payment
                </p>
              </div>
              <div className="px-6 pt-4 pb-8 space-y-3">
                <ActionInput
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Enter amount"
                  icon={<DollarSign className="w-4 h-4" />}
                  data-testid="input-payment-amount"
                />
                <ActionButton
                  variant="dark"
                  onClick={handleRecordPayment}
                  loading={isRecordingPayment}
                  data-testid="button-record-payment"
                >
                  Record Payment
                </ActionButton>
                <ActionButton
                  variant="outline"
                  onClick={() => setShowPaymentSheet(false)}
                  data-testid="button-cancel-payment"
                >
                  Cancel
                </ActionButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmSheet
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Invoice"
        description={`Are you sure you want to delete invoice ${invoice.invoiceNumber}? This action cannot be undone.`}
        confirmLabel="Delete Invoice"
        onConfirm={onDeleteInvoice}
        variant="destructive"
        loading={isDeletingInvoice}
        data-testid-confirm="button-confirm-delete-invoice"
        data-testid-cancel="button-cancel-delete-invoice"
      />
    </>
  );

  return createPortal(modalContent, document.body);
}
