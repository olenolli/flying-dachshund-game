import * as THREE from 'three';
import { QuestCue } from './QuestCue.js?v=5';
import { QuestTrail } from './QuestTrail.js?v=5';
import { RingChaseQuest } from './quests/RingChaseQuest.js?v=5';
import { DangerDashQuest } from './quests/DangerDashQuest.js?v=5';
import { StarCollectorQuest } from './quests/StarCollectorQuest.js?v=5';
import { CloudRaceQuest } from './quests/CloudRaceQuest.js?v=5';
import { WaterfallPlungeQuest } from './quests/WaterfallPlungeQuest.js?v=5';

export class QuestManager {
    constructor(scene, playerGroup) {
        this.scene = scene;
        this.player = playerGroup;
        this.quests = [];
        this.activeQuest = null;
        this.abandonPrompt = null; // quest name when abandon prompt is shown

        this.setupQuests();
    }

    setupQuests() {
        const questDefs = [
            {
                id: 'ring-chase',
                name: 'Sky Slalom',
                position: new THREE.Vector3(-60, 5, 100),
                cueRadius: 100,
                activationRadius: 20,
                instance: new RingChaseQuest(this.scene),
                cueColor: 0xffd700,
                description: 'Fly through all the glowing rings!',
            },
            {
                id: 'danger-dash',
                name: 'Danger Dash',
                position: new THREE.Vector3(80, 25, -80),
                cueRadius: 100,
                activationRadius: 25,
                instance: new DangerDashQuest(this.scene),
                cueColor: 0xff4444,
                description: 'Dodge the flying balls and spikes!',
            },
            {
                id: 'star-collector',
                name: 'Star Collector',
                position: new THREE.Vector3(120, 20, 60),
                cueRadius: 100,
                activationRadius: 25,
                instance: new StarCollectorQuest(this.scene),
                cueColor: 0x44ffdd,
                description: 'Collect all the floating stars!',
            },
            {
                id: 'cloud-race',
                name: 'Cloud Race',
                position: new THREE.Vector3(0, 55, 50),
                cueRadius: 120,
                activationRadius: 30,
                instance: new CloudRaceQuest(this.scene),
                cueColor: 0x88ccff,
                description: 'Fly through all the cloud checkpoints!',
            },
            {
                id: 'waterfall-plunge',
                name: 'Waterfall Plunge',
                position: new THREE.Vector3(-80, 35, -45),
                cueRadius: 100,
                activationRadius: 20,
                instance: new WaterfallPlungeQuest(this.scene),
                cueColor: 0x4488ff,
                description: 'Dive through the spiral rings!',
            },
        ];

        for (const def of questDefs) {
            const quest = {
                ...def,
                state: 'hidden',
                cue: new QuestCue(this.scene, def.position, def.cueColor),
                trail: new QuestTrail(this.scene, def.position, def.cueColor),
            };
            this.quests.push(quest);
        }
    }

    update(delta, elapsed) {
        const playerPos = this.player.position;

        for (const quest of this.quests) {
            const distance = playerPos.distanceTo(quest.position);

            switch (quest.state) {
                case 'hidden':
                    if (distance < quest.cueRadius) {
                        quest.state = 'discovered';
                        quest.cue.setReplayable(false);
                        quest.cue.show();
                        quest.trail.show();
                    }
                    break;

                case 'discovered':
                    quest.cue.update(elapsed, distance);
                    quest.trail.update(delta, playerPos);
                    if (distance < quest.activationRadius && !this.activeQuest) {
                        quest.state = 'active';
                        this.activeQuest = quest;
                        quest.instance.start();
                        quest.cue.hide();
                        quest.trail.hide();
                    }
                    break;

                case 'active':
                    quest.instance.update(delta, elapsed, playerPos);
                    if (quest.instance.isCompleted()) {
                        quest.state = 'completed';
                        this.activeQuest = null;
                        this.abandonPrompt = null;
                    } else {
                        // Show abandon prompt if player is far from quest
                        const abandonRadius = quest.activationRadius * 4;
                        if (distance > abandonRadius) {
                            this.abandonPrompt = quest.name;
                        } else {
                            this.abandonPrompt = null;
                        }
                    }
                    break;

                case 'completed':
                    // After completing, become replayable once player moves away
                    if (distance > quest.activationRadius * 2) {
                        quest.state = 'replayable';
                        quest.cue.setReplayable(true);
                        quest.cue.show();
                        quest.trail.show();
                    }
                    break;

                case 'replayable':
                    quest.cue.update(elapsed, distance);
                    quest.trail.update(delta, playerPos);
                    if (distance < quest.activationRadius && !this.activeQuest) {
                        quest.state = 'active';
                        this.activeQuest = quest;
                        quest.instance.reset();
                        quest.instance.start();
                        quest.cue.hide();
                        quest.trail.hide();
                    }
                    break;
            }
        }
    }

    abandonQuest() {
        if (!this.activeQuest) return;
        const quest = this.activeQuest;
        quest.instance.reset();
        quest.state = 'discovered';
        quest.cue.setReplayable(false);
        quest.cue.show();
        quest.trail.show();
        this.activeQuest = null;
        this.abandonPrompt = null;
    }

    getAbandonPrompt() {
        return this.abandonPrompt;
    }

    getActiveQuest() {
        return this.activeQuest;
    }

    getQuestStates() {
        return this.quests.map(q => ({
            id: q.id,
            name: q.name,
            state: q.state,
            description: q.description,
            progress: q.instance.getProgress ? q.instance.getProgress() : null,
        }));
    }
}
