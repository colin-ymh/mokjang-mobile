import {subscribeToOrganizationChanges} from '../api/management/management.api';
import {useEffect, useRef, useState} from 'react';
import {
  getChurchGroupOptions,
  GroupOption,
  toChurchGroupOptions,
} from '../api/member/group.api';
export default function useChurchGroups(churchId?: number) {
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const latestRequest = useRef(0);
  useEffect(
    () =>
      subscribeToOrganizationChanges((updated, confirmedRows) => {
        if (updated !== churchId) return;
        if (!confirmedRows) {
          setAttempt(value => value + 1);
          return;
        }
        latestRequest.current++;
        setGroups(toChurchGroupOptions(confirmedRows));
        setLoading(false);
        setError(false);
      }),
    [churchId],
  );
  useEffect(() => {
    let active = true;
    const request = ++latestRequest.current;
    const isCurrent = () => active && request === latestRequest.current;
    setGroups([]);
    setError(false);
    if (!churchId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getChurchGroupOptions(churchId)
      .then(value => {
        if (isCurrent()) setGroups(value);
      })
      .catch(() => {
        if (isCurrent()) setError(true);
      })
      .finally(() => {
        if (isCurrent()) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [churchId, attempt]);
  return {groups, loading, error, retry: () => setAttempt(v => v + 1)};
}
