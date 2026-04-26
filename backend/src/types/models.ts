export type RelationType = "SPOUSE" | "PARENT" | "CHILD" | "SIBLING";

export type Person = {
  id: number;
  firstName: string;
  lastName: string | null;
  gender: string | null;
  birthDate: string | null;
  deathDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Relationship = {
  id: string;
  personId: number;
  relatedPersonId: number;
  relationType: RelationType;
  createdAt: string;
};
