import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = "USD"): string {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

export function formatDateTime(dateInput: string | Date | number): {
    date: string;
    time: string;
    month: string;
    day: string;
    year: string;
    full: string;
} {
    const d = new Date(dateInput);

    const month = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    const day = d.toLocaleDateString("en-US", { day: "numeric" });
    const year = d.toLocaleDateString("en-US", { year: "numeric" });
    const date = d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
    });
    const time = d.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });

    return {
        date,
        time,
        month,
        day,
        year,
        full: `${date} • ${time}`,
    };
}

export function calculatePricing(
    items: { price: number; quantity: number }[],
    feePercent: number = 5.0,
    feeFixed: number = 0.99
) {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalTickets = items.reduce((sum, item) => sum + item.quantity, 0);

    // Platform service fee (5% + $0.99 per ticket)
    const serviceFee = subtotal > 0 ? Number(((subtotal * (feePercent / 100)) + (feeFixed * totalTickets)).toFixed(2)) : 0;

    // Stripe card processing fee (2.9% + $0.30)
    const processingFee = subtotal > 0 ? Number((((subtotal + serviceFee) * 0.029) + 0.30).toFixed(2)) : 0;

    const totalAmount = Number((subtotal + serviceFee + processingFee).toFixed(2));

    return {
        subtotal: Number(subtotal.toFixed(2)),
        serviceFee,
        processingFee,
        totalAmount,
        totalTickets,
    };
}
