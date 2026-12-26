import authorizeAxios from '../authorize-axios';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../../constants/env';
export type ChurchGroup = {
  id: string;
  name: string;
  order?: number;
  childGroupIds?: string[];
  childGroups?: ChurchGroup[];
};
export type GroupOption = {value: string; label: string; ancestorIds: string[]};
export const getChurchGroupOptions = async (
  churchId: number,
): Promise<GroupOption[]> => {
  const base = IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL;
  const visited = new Set<string>();
  const result: GroupOption[] = [];
  const visit = async (
    parentGroupId?: string,
    parentName = '',
    ancestorIds: string[] = [],
  ) => {
    let page = 1;
    while (true) {
      const response = await authorizeAxios.get(
        `${base}/churches/${churchId}/management/groups`,
        {params: {parentGroupId, page, take: 30}},
      );
      const groups: ChurchGroup[] = response.data.data;
      if (!Array.isArray(groups)) throw new Error('Invalid group response');
      const sorted = [...groups].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0),
      );
      let added = 0;
      for (const group of sorted) {
        const id = String(group.id);
        if (visited.has(id)) continue;
        visited.add(id);
        added++;
        const name = parentName ? `${parentName} / ${group.name}` : group.name;
        result.push({value: id, label: name, ancestorIds});
        if (group.childGroupIds?.length || group.childGroups?.length)
          await visit(id, name, [...ancestorIds, id]);
      }
      if (groups.length < 30 || added === 0) break;
      page++;
    }
  };
  await visit();
  return result;
};

export const getChurchOfficerOptions = async (churchId: number) => {
  const result: {value: string; label: string}[] = [];
  const known = new Set<string>();
  let page = 1;
  while (true) {
    const response = await authorizeAxios.get(
      `${
        IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL
      }/churches/${churchId}/management/officers`,
      {params: {page, take: 30}},
    );
    const data: {id: string; name: string}[] = response.data.data;
    if (!Array.isArray(data)) throw new Error('Invalid officers');
    let added = 0;
    for (const officer of data) {
      const value = String(officer.id);
      if (!known.has(value)) {
        known.add(value);
        result.push({value, label: officer.name});
        added++;
      }
    }
    if (data.length < 30 || !added) break;
    page++;
  }
  return result;
};
