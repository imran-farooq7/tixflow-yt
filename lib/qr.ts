import QRCode from "qrcode";
import crypto from "crypto";
const QR_STEP_SECONDS = 20
export const generateDynamicTicketToken = (ticketId: string, secret: string, timestampeMs: number = Date.now()): { token: string, expiredInSeconds: number, timeStep: number } => {
    if (!secret || secret.startsWith("REVOKED_")) {
        throw new Error("Secret must be a valid cryptographic key or a non-revoked secret")
    }
    const currentEpochSeconds = Math.floor(timestampeMs / 1000);
    const currentStep = Math.floor(currentEpochSeconds / QR_STEP_SECONDS);
    const expiredInSeconds = QR_STEP_SECONDS - (currentEpochSeconds % QR_STEP_SECONDS);
    const timestampHash = crypto
        .createHmac("sha256", secret)
        .update(`${ticketId}:${currentStep}`)
        .digest("hex")
        .slice(0, 10);
    const token = `TIX:${ticketId}:${currentStep}:${timestampHash}`;
    return { token, expiredInSeconds, timeStep: currentStep }
}


export function verifyDynamicTicketToken(
    tokenString: string,
    ticketId: string,
    secret: string
): { isValid: boolean; reason?: string } {
    try {
        if (!secret || secret.startsWith("REVOKED_")) {
            return { isValid: false, reason: "Ticket cryptographic secret has been revoked" };
        }

        const parts = tokenString.split(":");
        if (parts.length !== 4 || parts[0] !== "TIX") {
            return { isValid: false, reason: "Malformed ticket QR format" };
        }

        const [, scannedTicketId, scannedStepStr, scannedHash] = parts;
        if (scannedTicketId !== ticketId) {
            return { isValid: false, reason: "Ticket ID mismatch" };
        }

        const scannedStep = parseInt(scannedStepStr, 10);
        if (Number.isNaN(scannedStep)) {
            return { isValid: false, reason: "Invalid timestamp step in QR payload" };
        }

        const currentEpochSeconds = Math.floor(Date.now() / 1000);
        const currentStep = Math.floor(currentEpochSeconds / QR_STEP_SECONDS);
        const validSteps = [currentStep - 1, currentStep, currentStep + 1];

        if (!validSteps.includes(scannedStep)) {
            return {
                isValid: false,
                reason: "QR Code expired (anti-screenshot protection triggered)",
            };
        }

        const expectedHash = crypto
            .createHmac("sha256", secret)
            .update(`${ticketId}:${scannedStep}`)
            .digest("hex")
            .slice(0, 10);

        const scannedBuf = Buffer.from(scannedHash, "utf8");
        const expectedBuf = Buffer.from(expectedHash, "utf8");

        if (
            scannedBuf.length !== expectedBuf.length ||
            !crypto.timingSafeEqual(scannedBuf, expectedBuf)
        ) {
            return { isValid: false, reason: "Cryptographic signature invalid" };
        }

        return { isValid: true };
    } catch {
        return { isValid: false, reason: "Verification exception" };
    }
}

export async function renderQRCodeDataUrl(payload: string): Promise<string> {
    try {
        return await QRCode.toDataURL(payload, {
            errorCorrectionLevel: "L",
            margin: 4,
            color: { dark: "#000000", light: "#ffffff" },
            width: 340,
        });
    } catch (err) {
        console.error("QR Code generation error:", err);
        return "";
    }
}
