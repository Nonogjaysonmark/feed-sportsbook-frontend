import { instance } from "../instance";

type tItem = {
  id: number;
  order: number;
  name: string;
  type: string;
  origin?: string;
  parent: number;
  events: number[] | undefined;
  children?: tItem[] | undefined;
};

export type tStoiximanSidebarData = tItem[] | undefined;

export const apiGetStoiximanSidebar = async () => {
  const response = await instance.get<tStoiximanSidebarData>(
    `/cybet/matches/STOIXIMAN-SIDEBAR`,
  );

  return response.data;
};
