import {CONCEALED_MEMBER_VALUE} from '../constants/member-privacy';
import type {Member} from '../models/member/member';

export function getMemberDisplayName(
  member?: Pick<Member, 'name' | 'officer'> | null,
): string {
  const name = member?.name?.trim() ?? '';
  const officer = member?.officer?.name?.trim();
  return name && officer && officer !== CONCEALED_MEMBER_VALUE
    ? `${name} ${officer}`
    : name;
}
