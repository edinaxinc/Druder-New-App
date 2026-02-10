import { useState, useEffect, useCallback, useMemo } from "react";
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
  onDeleteInvoice: () => void;
  onRegenerateInvoice: () => void;
  onRemoveItem: (itemId: string) => void;
  isRecordingPayment: boolean;
  isUpdatingStatus: boolean;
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
  onDeleteInvoice,
  onRegenerateInvoice,
  onRemoveItem,
  isRecordingPayment,
  isUpdatingStatus,
  isDeletingInvoice,
  isRegenerating,
  isRemovingItem,
}: InvoiceDetailModalProps) {
  const [invoiceView, setInvoiceView] = useState<"detail" | "preview">("detail");
  const [expandedBillTo, setExpandedBillTo] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [sendToEmail, setSendToEmail] = useState("");
  const [sendCcEmail, setSendCcEmail] = useState("");
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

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
      setMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open, client?.email]);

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
    if (invoiceView === "preview") {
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
            onClick={() => setInvoiceView("preview")}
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

  const renderPreviewView = () => (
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
        </Card>

        <Card className="rounded-[14px] p-6 space-y-6">
          <div className="text-center space-y-1">
            <p className="text-lg font-bold text-foreground">
              {branding?.companyName || "Your Company"}
            </p>
            {branding?.companyAddress && (
              <p className="text-xs text-muted-foreground">{branding.companyAddress}</p>
            )}
            {branding?.contactEmail && (
              <p className="text-xs text-muted-foreground">{branding.contactEmail}</p>
            )}
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">Bill To</p>
            <p className="text-sm font-medium text-foreground">{invoice.clientName}</p>
            {client?.email && (
              <p className="text-xs text-muted-foreground">{client.email}</p>
            )}
          </div>

          <div className="border-t border-border pt-4">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground border-b border-border pb-2">
              <div className="col-span-6">Description</div>
              <div className="col-span-3 text-right">Date</div>
              <div className="col-span-3 text-right">Amount</div>
            </div>
            {invoice.items.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 py-2 text-sm border-b border-border last:border-0">
                <div className="col-span-6 text-foreground truncate">{item.description}</div>
                <div className="col-span-3 text-right text-muted-foreground text-xs">
                  {item.completedAt ? format(new Date(item.completedAt), "MM/dd") : "—"}
                </div>
                <div className="col-span-3 text-right text-foreground">
                  {formatCurrency(item.amount)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border pt-4 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-foreground">{formatCurrency(itemsSubtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax</span>
              <span className="text-foreground">{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-border">
              <span className="text-foreground">Total</span>
              <span className="text-foreground">{formatCurrency(invoice.totalAmount)}</span>
            </div>
          </div>

          {branding?.invoiceNote && (
            <div className="border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">{branding.invoiceNote}</p>
            </div>
          )}
        </Card>
      </div>

      <div className="sticky bottom-0 bg-background border-t border-border p-4 z-[1000]">
        <ActionButton
          variant="dark"
          onClick={() => {
            onUpdateStatus("sent");
            setInvoiceView("detail");
          }}
          loading={isUpdatingStatus}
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
                {invoiceView === "preview" ? (
                  <span className="flex items-center gap-1">
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </span>
                ) : (
                  "Done"
                )}
              </button>
              <p className="text-sm font-medium text-foreground" data-testid="text-invoice-number">
                Invoice {invoice.invoiceNumber}
              </p>
              <button
                className="text-base font-bold text-foreground min-w-[60px] text-right"
                onClick={() => setInvoiceView(invoiceView === "preview" ? "detail" : "preview")}
                data-testid="button-toggle-preview"
              >
                {invoiceView === "preview" ? "Detail" : "Preview"}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pt-4">
            {invoiceView === "detail" ? renderDetailView() : renderPreviewView()}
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
