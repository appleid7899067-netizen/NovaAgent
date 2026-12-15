import { I18nKey } from "#/i18n/declaration";

/** A reply shorter than this is a status line, not something to follow up on. */
const MIN_REPLY_LENGTH = 40;

const ENDS_WITH_QUESTION = /\?[^\S\n]*$/;
const HAS_CODE = /```[\s\S]*?```/;

/**
 * The chips offered under the latest reply. They are derived from the reply
 * itself — an answer that ends in a question gets quick yes/no answers, an
 * answer carrying code offers tests — so nothing is generated and no extra
 * model call is spent.
 */
export function buildFollowUpSuggestions(reply: string): I18nKey[] {
  const text = reply.trim();
  if (text.length < MIN_REPLY_LENGTH) return [];

  if (ENDS_WITH_QUESTION.test(text)) {
    return [
      I18nKey.CHAT$FOLLOW_UP_YES,
      I18nKey.CHAT$FOLLOW_UP_NO,
      I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
    ];
  }

  if (HAS_CODE.test(text)) {
    return [
      I18nKey.CHAT$FOLLOW_UP_ADD_TESTS,
      I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
      I18nKey.CHAT$FOLLOW_UP_NEXT_STEP,
    ];
  }

  return [
    I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
    I18nKey.CHAT$FOLLOW_UP_EXAMPLE,
    I18nKey.CHAT$FOLLOW_UP_NEXT_STEP,
  ];
}
