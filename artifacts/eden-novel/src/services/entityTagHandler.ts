import { processEntityDecisionTag } from './entityAgencyService';
import { pushEmotionEvent, addEntityMemory, addKnownFact, addSuspicion, updateEntitySoul } from '../database/entitySoulDB';

export interface EntityTagEvent {
  type: 'decision' | 'emotion' | 'reject_mc' | 'accept_mc' | 'memory' | 'secret_revealed' | 'knowledge_gained' | 'goal_changed';
  entityUid: string;
  payload: Record<string, string>;
}

export async function handleEntityTags(
  novelId: number,
  timelineId: string,
  sceneNumber: number,
  fullText: string,
): Promise<EntityTagEvent[]> {
  const events: EntityTagEvent[] = [];
  const TAG_RE = /\/entity_([a-z_]+):([^/\n]*)\//g;
  let match: RegExpExecArray | null;

  while ((match = TAG_RE.exec(fullText)) !== null) {
    const tagType = match[1]!;
    const rawValue = match[2]!.trim();

    try {
      if (tagType === 'emotion') {
        const [uid, emotion, intensityStr] = rawValue.split(':');
        if (uid && emotion) {
          const intensity = parseInt(intensityStr ?? '50', 10);
          await pushEmotionEvent(novelId, uid, timelineId, emotion, isNaN(intensity) ? 50 : intensity, 'AI narrative event', sceneNumber);
          events.push({ type: 'emotion', entityUid: uid, payload: { emotion, intensity: String(intensity) } });
        }

      } else if (tagType === 'decision') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const rest = rawValue.slice(colonIdx + 1);
        const colonIdx2 = rest.indexOf(':');
        const decisionType = rest.slice(0, colonIdx2) as Parameters<typeof processEntityDecisionTag>[2];
        const reason = rest.slice(colonIdx2 + 1);
        if (uid && decisionType) {
          await processEntityDecisionTag(novelId, uid, decisionType, reason, sceneNumber, timelineId);
          events.push({ type: 'decision', entityUid: uid, payload: { decisionType, reason } });
        }

      } else if (tagType === 'reject_mc') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const reason = rawValue.slice(colonIdx + 1);
        if (uid) {
          await processEntityDecisionTag(novelId, uid, 'reject_mc', reason, sceneNumber, timelineId);
          events.push({ type: 'reject_mc', entityUid: uid, payload: { reason } });
        }

      } else if (tagType === 'accept_mc') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const reason = rawValue.slice(colonIdx + 1);
        if (uid) {
          await processEntityDecisionTag(novelId, uid, 'accept_mc', reason, sceneNumber, timelineId);
          events.push({ type: 'accept_mc', entityUid: uid, payload: { reason } });
        }

      } else if (tagType === 'memory') {
        const parts = rawValue.split(':');
        const uid      = parts[0] ?? '';
        const memType  = (parts[1] ?? 'event') as Parameters<typeof addEntityMemory>[0]['memory_type'];
        const content  = parts[2] ?? '';
        const subjUid  = parts[3] ?? '';
        const coloring = parts[4] ?? 'neutral';
        const importance = parseInt(parts[5] ?? '50', 10);
        if (uid && content) {
          await addEntityMemory({
            novel_id: novelId, entity_uid: uid, timeline_id: timelineId,
            memory_type: memType, content, subject_uid: subjUid,
            emotional_coloring: coloring, importance: isNaN(importance) ? 50 : importance,
            is_distorted: false, distortion_note: '',
            created_at_scene: sceneNumber,
          });
          events.push({ type: 'memory', entityUid: uid, payload: { content } });
        }

      } else if (tagType === 'knowledge') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const fact = rawValue.slice(colonIdx + 1);
        if (uid && fact) {
          await addKnownFact(novelId, uid, fact);
          events.push({ type: 'knowledge_gained', entityUid: uid, payload: { fact } });
        }

      } else if (tagType === 'suspicion') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const suspicion = rawValue.slice(colonIdx + 1);
        if (uid && suspicion) {
          await addSuspicion(novelId, uid, suspicion);
        }

      } else if (tagType === 'goal_changed') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const newGoal = rawValue.slice(colonIdx + 1);
        if (uid && newGoal) {
          await updateEntitySoul(novelId, uid, { current_goal: newGoal });
          events.push({ type: 'goal_changed', entityUid: uid, payload: { newGoal } });
        }

      } else if (tagType === 'secret') {
        const colonIdx = rawValue.indexOf(':');
        const uid = rawValue.slice(0, colonIdx);
        const secret = rawValue.slice(colonIdx + 1);
        if (uid && secret) {
          await updateEntitySoul(novelId, uid, { current_secret: secret });
        }
      }
    } catch (err) {
      console.warn(`[LES] Failed to process entity tag ${tagType}:`, err);
    }
  }

  return events;
}
