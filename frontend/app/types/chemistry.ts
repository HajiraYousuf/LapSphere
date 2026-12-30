export type VisualEffect =
  | "bubbles"
  | "flame"
  | "gas"
  | "color_change"
  | "precipitate"
  | "heat";

export interface StudentContext {
  name: string;
  level: number;
  course: string;
  recent_reactions: string[];
}

export interface TubeSelection {
  tube_a: string;
  tube_b: string;
  temperature_c: number;
}

export interface ReactPayload {
  prompt: string;
  temperature_c?: number;
  tubes?: {
    tube_a: string;
    tube_b: string;
  };
  student?: StudentContext;
}
export interface ReactionResult {
  chemical_a: string;
  chemical_b: string;
  reaction_name: string;
  equation: string;
  visual_effect: VisualEffect | string;
  liquid_color_hex: string;
  intensity: number; // 1 - 5
  steps: string[];
  student_feedback: string;
  explanation: string;
  safety_note: string;
}