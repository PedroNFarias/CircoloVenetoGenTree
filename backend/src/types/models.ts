export type RelationType = "SPOUSE" | "PARENT" | "CHILD" | "SIBLING";

export type Person = {
  id: string;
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
  personId: string;
  relatedPersonId: string;
  relationType: RelationType;
  createdAt: string;
};
