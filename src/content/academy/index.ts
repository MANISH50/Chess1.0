import type { Section } from '../../training/types';
import { S1 } from './s1-board';
import { S2 } from './s2-moves';
import { S3 } from './s3-rules';
import { S4 } from './s4-mates';
import { S5 } from './s5-openings';
import { S6 } from './s6-tactics';
import { S7 } from './s7-strategy';
import { S8 } from './s8-endgames';

/** The Academy: 8 sections, each unlocking the next. */
export const SECTIONS: Section[] = [S1, S2, S3, S4, S5, S6, S7, S8];
