export type Reply = {
  uri: string;
  name: string;
  handle: string;
  text: string;
  deep?: boolean;
};

export type Thread = {
  uri: string;
  name: string;
  handle: string;
  stamp: string;
  text: string;
  /** Settled counts. Never live — see docs/rebuild.md, "paper doesn't update live". */
  kept: number;
  returned: number;
  replies: Reply[];
};
