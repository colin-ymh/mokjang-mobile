import {
  getOrganizations,
  type OrganizationRow,
} from '../management/management.api';
import authorizeAxios from '../authorize-axios';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../../constants/env';
export type ChurchGroup = {
  id: string;
  name: string;
  order?: number;
  childGroupIds?: string[];
  childGroups?: ChurchGroup[];
};
export type GroupOption = {
  value: string;
  label: string;
  ancestorIds: string[];
  name?: string;
};
export const toChurchGroupOptions = (
  rows: readonly OrganizationRow[],
): GroupOption[] =>
  rows.map(({value, label, name, ancestorIds}) => ({
    value,
    label,
    name,
    ancestorIds,
  }));

export const getChurchGroupOptions = async (churchId: number) =>
  toChurchGroupOptions(await getOrganizations(churchId, 'group'));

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
