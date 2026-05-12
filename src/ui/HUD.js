export class HUD {
    constructor(questManager) {
        this.questManager = questManager;
        this.questTextEl = document.getElementById('quest-text');
        this.questCounterEl = document.getElementById('quest-counter');
        this.altitudeEl = document.getElementById('altitude');
        this.lastState = null;
        this.hintShown = false;
        this.showingAbandonPrompt = false;

        // Listen for Enter to abandon quest
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Enter' && this.showingAbandonPrompt) {
                this.questManager.abandonQuest();
                this.showingAbandonPrompt = false;
                this.showQuestText('Quest abandoned');
                setTimeout(() => this.hideQuestText(), 2000);
            }
        });
    }

    update() {
        const states = this.questManager.getQuestStates();
        const active = this.questManager.getActiveQuest();
        const abandonPrompt = this.questManager.getAbandonPrompt();

        if (abandonPrompt) {
            this.showingAbandonPrompt = true;
            this.showQuestText(`Too far from ${abandonPrompt}! Press Enter to abandon, or fly back.`);
            this.hideCounter();
        } else if (active) {
            this.showingAbandonPrompt = false;
            const quest = states.find(s => s.id === active.id);
            if (quest) {
                this.showQuestText(quest.name + ': ' + quest.description);
                if (quest.progress) {
                    this.showCounter(quest.progress.text);
                } else {
                    this.hideCounter();
                }
            }
        } else {
            this.showingAbandonPrompt = false;
            // Check for just-completed quests
            const justCompleted = states.find(s =>
                s.state === 'completed' && this.lastState?.[s.id] === 'active'
            );
            if (justCompleted) {
                this.showQuestText(justCompleted.name + ' Complete!');
                this.hideCounter();
                setTimeout(() => this.hideQuestText(), 3000);
            } else if (!this.questTextEl.classList.contains('visible') || this.lastState === null) {
                // Show exploration hint when quests are nearby
                const hasVisible = states.some(s => s.state === 'discovered' || s.state === 'replayable');
                if (hasVisible && !this.hintShown) {
                    this.showQuestText('Follow the glowing trails to find quests...');
                    this.hintShown = true;
                    setTimeout(() => this.hideQuestText(), 4000);
                }
            }
        }

        // Track state for completion detection
        this.lastState = {};
        for (const s of states) {
            this.lastState[s.id] = s.state;
        }

        // Altitude display
        const player = this.questManager.player;
        if (player && this.altitudeEl) {
            this.altitudeEl.textContent = `Alt: ${Math.round(player.position.y)}m`;
        }
    }

    showQuestText(text) {
        this.questTextEl.textContent = text;
        this.questTextEl.classList.add('visible');
    }

    hideQuestText() {
        this.questTextEl.classList.remove('visible');
    }

    showCounter(text) {
        this.questCounterEl.textContent = text;
        this.questCounterEl.classList.add('visible');
    }

    hideCounter() {
        this.questCounterEl.classList.remove('visible');
    }
}
