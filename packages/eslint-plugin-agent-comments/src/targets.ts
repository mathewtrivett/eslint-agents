import {
  AccessibilityTraits,
  ClassMemberKinds,
  Targets,
  Traits,
  TypeKinds,
  TypeMemberKinds,
  VariableKinds,
  type Target,
  type Trait,
} from "./classification.js";

interface TargetFacts {
  fixable: boolean;
  traits: readonly Trait[];
}

const TARGET_FACTS: Record<Target, TargetFacts> = {
  [Targets.FileHeader]: { fixable: false, traits: [] },
  [Targets.Trailing]: { fixable: true, traits: [] },
  [Targets.Statement]: { fixable: true, traits: [] },
  [Targets.Function]: { fixable: false, traits: [Traits.Exported] },
  [Targets.Variable]: { fixable: false, traits: [Traits.Exported, ...VariableKinds] },
  [Targets.Class]: { fixable: false, traits: [Traits.Exported, Traits.Implements] },
  [Targets.ClassMember]: {
    fixable: false,
    traits: [
      Traits.Exported,
      Traits.Implements,
      Traits.Static,
      ...AccessibilityTraits,
      ...ClassMemberKinds,
    ],
  },
  [Targets.Enum]: { fixable: false, traits: [Traits.Exported] },
  [Targets.EnumMember]: { fixable: false, traits: [Traits.Exported] },
  [Targets.Type]: { fixable: false, traits: [Traits.Exported, ...TypeKinds] },
  [Targets.TypeMember]: { fixable: false, traits: [Traits.Exported, ...TypeMemberKinds] },
  [Targets.Namespace]: { fixable: false, traits: [Traits.Exported] },
};

export const targetTraits = (target: Target): readonly Trait[] => TARGET_FACTS[target].traits;

export const isDeclarationTarget = (target: Target): boolean => targetTraits(target).length > 0;

export const isFixableTarget = (target: Target): boolean => TARGET_FACTS[target].fixable;

export const ALL_TRAITS: readonly Trait[] = [
  ...new Set(Object.values(TARGET_FACTS).flatMap((facts) => facts.traits)),
];
