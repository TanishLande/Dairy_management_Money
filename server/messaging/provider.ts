import { normalizePhone } from "@/lib/validations/common"

export interface SendMessageParams {
  toPhone: string
  message: string
  customerName?: string
  amountDue?: number
}

export interface SendMessageResult {
  success: boolean
  messageId?: string
  channel: "WHATSAPP" | "SMS"
  provider: "WAME" | "WHATSAPP_CLOUD" | "MSG91"
  error?: string
  waUrl?: string
}

export interface MessagingProvider {
  id: "WAME" | "WHATSAPP_CLOUD" | "MSG91"
  name: string
  channel: "WHATSAPP" | "SMS"
  isConfigured(): boolean
  sendMessage(params: SendMessageParams): Promise<SendMessageResult>
}

/**
 * 1. WhatsApp Click-to-Chat (wa.me) Provider
 * Zero-cost, zero-configuration default that opens native WhatsApp prefilled.
 */
export class WhatsAppClickToChatProvider implements MessagingProvider {
  id = "WAME" as const
  name = "WhatsApp Click-to-Chat (Zero-cost wa.me)"
  channel = "WHATSAPP" as const

  isConfigured(): boolean {
    return true
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    const digits = normalizePhone(params.toPhone)
    const internationalPhone = digits.length === 10 ? `91${digits}` : digits
    const waUrl = `https://wa.me/${internationalPhone}?text=${encodeURIComponent(params.message)}`

    return {
      success: true,
      channel: "WHATSAPP",
      provider: "WAME",
      waUrl,
    }
  }
}

/**
 * 2. WhatsApp Business Cloud API Provider
 * Active only when WHATSAPP_TOKEN and WHATSAPP_PHONE_ID are configured in environment.
 */
export class WhatsAppCloudApiProvider implements MessagingProvider {
  id = "WHATSAPP_CLOUD" as const
  name = "WhatsApp Business Cloud API (Meta)"
  channel = "WHATSAPP" as const

  isConfigured(): boolean {
    return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID)
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    const token = process.env.WHATSAPP_TOKEN
    const phoneId = process.env.WHATSAPP_PHONE_ID

    if (!token || !phoneId) {
      return {
        success: false,
        channel: "WHATSAPP",
        provider: "WHATSAPP_CLOUD",
        error: "WhatsApp Cloud API keys (WHATSAPP_TOKEN, WHATSAPP_PHONE_ID) are not configured.",
      }
    }

    const digits = normalizePhone(params.toPhone)
    const recipient = digits.length === 10 ? `91${digits}` : digits

    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "text",
      text: {
        preview_url: false,
        body: params.message,
      },
    }

    // Retry loop with exponential backoff (max 2 retries)
    const maxRetries = 2
    let lastError = ""

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          // Delay before retry (1s, 2s)
          await new Promise((resolve) => setTimeout(resolve, attempt * 1000))
        }

        const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        })

        const data = await res.json()

        if (res.ok && data.messages?.[0]?.id) {
          return {
            success: true,
            messageId: data.messages[0].id,
            channel: "WHATSAPP",
            provider: "WHATSAPP_CLOUD",
          }
        }

        lastError = data.error?.message || `HTTP ${res.status}: Failed to send WhatsApp message`
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
      }
    }

    return {
      success: false,
      channel: "WHATSAPP",
      provider: "WHATSAPP_CLOUD",
      error: lastError,
    }
  }
}

/**
 * 3. MSG91 SMS Provider
 * Active only when MSG91_AUTH_KEY is configured in environment.
 */
export class Msg91SmsProvider implements MessagingProvider {
  id = "MSG91" as const
  name = "MSG91 SMS Gateway"
  channel = "SMS" as const

  isConfigured(): boolean {
    return Boolean(process.env.MSG91_AUTH_KEY)
  }

  async sendMessage(params: SendMessageParams): Promise<SendMessageResult> {
    const authKey = process.env.MSG91_AUTH_KEY

    if (!authKey) {
      return {
        success: false,
        channel: "SMS",
        provider: "MSG91",
        error: "MSG91_AUTH_KEY is not configured.",
      }
    }

    const digits = normalizePhone(params.toPhone)
    const mobile = digits.length === 10 ? `91${digits}` : digits

    const payload = {
      sender: "DAIRYB",
      route: "4",
      country: "91",
      sms: [
        {
          message: params.message,
          to: [mobile],
        },
      ],
    }

    const maxRetries = 2
    let lastError = ""

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, attempt * 1000))
        }

        const res = await fetch("https://api.msg91.com/api/v2/sendsms", {
          method: "POST",
          headers: {
            authkey: authKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        })

        const data = await res.json()

        if (res.ok && (data.type === "success" || data.status === "success" || data.message_id)) {
          return {
            success: true,
            messageId: data.message_id || data.request_id || "msg91_sent",
            channel: "SMS",
            provider: "MSG91",
          }
        }

        lastError = data.message || `HTTP ${res.status}: MSG91 failed`
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
      }
    }

    return {
      success: false,
      channel: "SMS",
      provider: "MSG91",
      error: lastError,
    }
  }
}

// Singletons
export const clickToChatProvider = new WhatsAppClickToChatProvider()
export const whatsappCloudProvider = new WhatsAppCloudApiProvider()
export const msg91Provider = new Msg91SmsProvider()

/**
 * Lists configuration state of all messaging providers.
 */
export function getMessagingProvidersStatus() {
  return [
    {
      id: clickToChatProvider.id,
      name: clickToChatProvider.name,
      channel: clickToChatProvider.channel,
      isConfigured: clickToChatProvider.isConfigured(),
      description: "Direct WhatsApp click-to-chat links (free, zero setup)",
    },
    {
      id: whatsappCloudProvider.id,
      name: whatsappCloudProvider.name,
      channel: whatsappCloudProvider.channel,
      isConfigured: whatsappCloudProvider.isConfigured(),
      description: "Official Meta WhatsApp Business Cloud API (automated background sending)",
    },
    {
      id: msg91Provider.id,
      name: msg91Provider.name,
      channel: msg91Provider.channel,
      isConfigured: msg91Provider.isConfigured(),
      description: "Indian SMS gateway for text notifications without internet",
    },
  ]
}

/**
 * Returns the best active provider for a channel or preferred mode.
 */
export function getActiveMessagingProvider(
  preferred?: "WHATSAPP" | "SMS" | "WAME" | "WHATSAPP_CLOUD" | "MSG91"
): MessagingProvider {
  if (preferred === "WAME") {
    return clickToChatProvider
  }

  if (preferred === "WHATSAPP_CLOUD") {
    return whatsappCloudProvider.isConfigured() ? whatsappCloudProvider : clickToChatProvider
  }

  if (preferred === "MSG91" || preferred === "SMS") {
    return msg91Provider.isConfigured() ? msg91Provider : clickToChatProvider
  }

  if (preferred === "WHATSAPP") {
    return whatsappCloudProvider.isConfigured() ? whatsappCloudProvider : clickToChatProvider
  }

  return whatsappCloudProvider.isConfigured() ? whatsappCloudProvider : clickToChatProvider
}
