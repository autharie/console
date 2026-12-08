export type LoginTheme = {
  color: string
  background: string
}

export type EmailProvider = 'SMTP' | 'Postmark' | 'Amazon SES'

export type PhoneProvider = 'Twilio' | 'Vonage' | 'None'
