import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Wallet, CreditCard } from "lucide-react";

interface PaymentMethodSelectionProps {
    paymentMethod: 'online' | 'venue';
    onSelectPaymentMethod: (method: 'online' | 'venue') => void;
}

export const PaymentMethodSelection = ({
    paymentMethod,
    onSelectPaymentMethod
}: PaymentMethodSelectionProps) => {
    return (
        <div className="space-y-2 mt-4 pt-4 border-t">
            <Label className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-muted-foreground" />
                Payment Method
            </Label>
            <div className="grid grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={() => onSelectPaymentMethod('venue')}
                    className={cn(
                        "p-4 rounded-xl border-2 text-center transition-all hover:shadow-md",
                        paymentMethod === 'venue'
                            ? "border-primary bg-primary/5 shadow-lg"
                            : "border-border hover:border-primary"
                    )}
                >
                    <div className="flex justify-center mb-2">
                        <Wallet className={cn(
                            "w-6 h-6",
                            paymentMethod === 'venue' ? "text-primary" : "text-muted-foreground"
                        )} />
                    </div>
                    <div className="font-semibold mb-1">Pay at Venue</div>
                    <div className="text-xs text-muted-foreground">Pay when you arrive</div>
                </button>
                <button
                    type="button"
                    onClick={() => onSelectPaymentMethod('online')}
                    className={cn(
                        "p-4 rounded-xl border-2 text-center transition-all hover:shadow-md",
                        paymentMethod === 'online'
                            ? "border-primary bg-primary/5 shadow-lg"
                            : "border-border hover:border-primary"
                    )}
                >
                    <div className="flex justify-center mb-2">
                        <CreditCard className={cn(
                            "w-6 h-6",
                            paymentMethod === 'online' ? "text-primary" : "text-muted-foreground"
                        )} />
                    </div>
                    <div className="font-semibold mb-1">Pay Online</div>
                    <div className="text-xs text-muted-foreground">Pay now securely</div>
                </button>
            </div>
            {paymentMethod === 'online' && (
                <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg text-sm text-blue-900 dark:text-blue-100">
                    <p className="font-medium">Online payment will be processed after admin confirms your booking.</p>
                </div>
            )}
        </div>
    );
};
