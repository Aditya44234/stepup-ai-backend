/**
 * Internal domain event names. Payload shapes are documented inline per
 * event; listeners subscribe independently in events/listeners/*.
 */
export const EVENT_NAMES = {
  USER_REGISTERED: "user.registered",
  EMAIL_VERIFIED: "email.verified",
  RESUME_UPLOADED: "resume.uploaded",
  INTERNSHIP_PUBLISHED: "internship.published",
  INTERNSHIP_APPLIED: "internship.applied",
  APPLICATION_STATUS_CHANGED: "application.status_changed",
  INTERVIEW_SCHEDULED: "interview.scheduled",
  PAYMENT_COMPLETED: "payment.completed",
  SUBSCRIPTION_ACTIVATED: "subscription.activated",
  SUBSCRIPTION_CANCELLED: "subscription.cancelled",

  EVENT_REGISTRATION_CREATED: "event.registration_created",
  EVENT_REGISTRATION_CANCELLED: "event.registration_cancelled",
  EVENT_REMINDER_DUE: "event.reminder_due",
  EVENT_CANCELLED: "event.cancelled",
  EVENT_WAITLIST_PROMOTED: "event.waitlist_promoted",

  COMMUNITY_COMMENT_CREATED: "community.comment_created",
  COMMUNITY_REPLY_CREATED: "community.reply_created",
  COMMUNITY_MENTION_CREATED: "community.mention_created",
  COMMUNITY_LIKE_CREATED: "community.like_created",
} as const;

export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];
