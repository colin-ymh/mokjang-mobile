import {useEffect, useState} from 'react';
import {getChurchGroupOptions, GroupOption} from '../api/member/group.api';
export default function useChurchGroups(churchId?: number) {
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setGroups([]);
    setError(false);
    if (!churchId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getChurchGroupOptions(churchId)
      .then(value => {
        if (active) setGroups(value);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [churchId, attempt]);
  return {groups, loading, error, retry: () => setAttempt(v => v + 1)};
}
