// 保存キーは作品名で始める（portforio の全作品は同じオリジンで localStorage を共有するため）
const STORAGE_SETTINGS = 'pomodoro-timer.settings';
const STORAGE_COUNT = 'pomodoro-timer.todayCount';
const APP_TITLE = 'ポモドーロタイマー';

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function clampMinutes(value, max, fallback) {
    const n = parseInt(value, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(Math.max(n, 1), max);
}

class PomodoroTimer {
    constructor() {
        this.modes = {
            work: { duration: 25, label: '作業時間' },
            'short-break': { duration: 5, label: '短い休憩' },
            'long-break': { duration: 15, label: '長い休憩' }
        };
        
        this.currentMode = 'work';
        this.timeLeft = this.modes[this.currentMode].duration * 60;
        this.totalTime = this.timeLeft;
        this.isRunning = false;
        this.sessionCount = 0;
        this.timer = null;
        
        this.settings = {
            workDuration: 25,
            shortBreakDuration: 5,
            longBreakDuration: 15,
            autoStart: false,
            soundEnabled: true
        };
        
        this.initializeElements();
        this.loadSettings();
        this.bindEvents();
        this.updateDisplay();
        this.updateProgressRing();
    }
    
    initializeElements() {
        // タイマー表示要素
        this.minutesEl = document.querySelector('.minutes');
        this.secondsEl = document.querySelector('.seconds');
        this.progressRing = document.querySelector('.progress-ring-progress');
        
        // コントロールボタン
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        
        // モード選択ボタン
        this.modeButtons = document.querySelectorAll('.mode-btn');
        
        // 情報表示
        this.sessionCountEl = document.getElementById('sessionCount');
        this.currentModeEl = document.getElementById('currentMode');
        
        // 設定関連
        this.settingsBtn = document.getElementById('settingsBtn');
        this.settingsModal = document.getElementById('settingsModal');
        this.closeModalBtn = document.getElementById('closeModal');
        this.saveSettingsBtn = document.getElementById('saveSettings');
        
        // 設定入力フィールド
        this.workDurationInput = document.getElementById('workDuration');
        this.shortBreakInput = document.getElementById('shortBreakDuration');
        this.longBreakInput = document.getElementById('longBreakDuration');
        this.autoStartInput = document.getElementById('autoStart');
        this.soundEnabledInput = document.getElementById('soundEnabled');
        
        // 通知
        this.notification = document.getElementById('notification');
        this.notificationText = document.querySelector('.notification-text');
        
        // プログレスリングの設定
        // スマホ幅では CSS で半径を小さくしているので、実際の値を読む
        this.progressRingRadius = parseFloat(getComputedStyle(this.progressRing).r) || 140;
        this.progressRingCircumference = 2 * Math.PI * this.progressRingRadius;
        this.progressRing.style.strokeDasharray = this.progressRingCircumference;
    }
    
    bindEvents() {
        // コントロールボタンのイベント
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
        
        // モード選択ボタンのイベント
        this.modeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.target.dataset.mode;
                this.switchMode(mode);
            });
        });
        
        // 設定モーダルのイベント
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.closeModalBtn.addEventListener('click', () => this.closeSettings());
        this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        
        // モーダル外クリックで閉じる
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.closeSettings();
            }
        });
        
        // キーボードショートカット
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !e.target.matches('input')) {
                e.preventDefault();
                this.isRunning ? this.pause() : this.start();
            } else if (e.code === 'KeyR' && !e.target.matches('input')) {
                e.preventDefault();
                this.reset();
            }
        });
        
        // ページの可視性変更時の処理
        document.addEventListener('visibilitychange', () => {
            // 戻ってきたときに、止まっていた表示をすぐ追いつかせる
            if (!document.hidden && this.isRunning) {
                this.tick();
            }
        });
    }
    
    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.startBtn.style.display = 'none';
            this.pauseBtn.style.display = 'flex';
            
            // 終了時刻を覚えておき、毎回そこから残りを計算する（裏のタブで時間がずれないように）
            this.endAt = Date.now() + this.timeLeft * 1000;
            this.timer = setInterval(() => {
                this.tick();
            }, 250);
            
            this.showNotification('タイマーを開始しました');
        }
    }
    
    pause() {
        if (this.isRunning) {
            this.isRunning = false;
            this.startBtn.style.display = 'flex';
            this.pauseBtn.style.display = 'none';
            
            clearInterval(this.timer);
            document.title = APP_TITLE;
            this.showNotification('タイマーを一時停止しました');
        }
    }
    
    reset() {
        this.isRunning = false;
        this.startBtn.style.display = 'flex';
        this.pauseBtn.style.display = 'none';
        
        clearInterval(this.timer);
        document.title = APP_TITLE;
        
        this.timeLeft = this.modes[this.currentMode].duration * 60;
        this.totalTime = this.timeLeft;
        this.updateDisplay();
        this.updateProgressRing();
        
        this.showNotification('タイマーをリセットしました');
    }
    
    tick() {
        const left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
        if (left === this.timeLeft && left > 0) return;
        this.timeLeft = left;
        this.updateDisplay();
        this.updateProgressRing();
        this.updateTitle();
        
        if (this.timeLeft <= 0) {
            this.complete();
        }
    }
    
    complete() {
        this.isRunning = false;
        this.startBtn.style.display = 'flex';
        this.pauseBtn.style.display = 'none';
        
        clearInterval(this.timer);
        document.title = APP_TITLE;
        
        // セッション完了のアニメーション
        document.querySelector('.timer-container').classList.add('completed');
        setTimeout(() => {
            document.querySelector('.timer-container').classList.remove('completed');
        }, 600);
        
        // 音声通知
        if (this.settings.soundEnabled) {
            this.playNotificationSound();
        }
        
        // セッションカウントの更新
        if (this.currentMode === 'work') {
            this.sessionCount++;
            this.sessionCountEl.textContent = this.sessionCount;
            this.saveCount();
        }
        
        // 次のモードを決定
        let nextMode;
        if (this.currentMode === 'work') {
            nextMode = this.sessionCount % 4 === 0 ? 'long-break' : 'short-break';
        } else {
            nextMode = 'work';
        }
        
        // 通知メッセージ
        const messages = {
            work: '作業時間が終了しました！休憩しましょう。',
            'short-break': '短い休憩が終了しました！作業を再開しましょう。',
            'long-break': '長い休憩が終了しました！作業を再開しましょう。'
        };
        
        this.showNotification(messages[this.currentMode]);
        
        // 次のモードに切り替え
        this.switchMode(nextMode);
        
        // 自動開始が有効な場合
        if (this.settings.autoStart) {
            setTimeout(() => {
                this.start();
            }, 2000);
        }
    }
    
    switchMode(mode) {
        if (this.isRunning) {
            this.pause();
        }
        
        this.currentMode = mode;
        this.timeLeft = this.modes[mode].duration * 60;
        this.totalTime = this.timeLeft;
        
        // モードボタンの更新
        this.modeButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === mode) {
                btn.classList.add('active');
            }
        });
        
        // 現在のモード表示を更新
        this.currentModeEl.textContent = this.modes[mode].label;
        
        // 色テーマの更新
        document.body.className = mode === 'work' ? 'work-mode' : 'break-mode';
        
        this.updateDisplay();
        this.updateProgressRing();
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        
        this.minutesEl.textContent = minutes.toString().padStart(2, '0');
        this.secondsEl.textContent = seconds.toString().padStart(2, '0');
    }
    
    updateProgressRing() {
        const progress = (this.totalTime - this.timeLeft) / this.totalTime;
        const offset = this.progressRingCircumference * (1 - progress);
        this.progressRing.style.strokeDashoffset = offset;
    }
    
    updateTitle() {
        if (this.isRunning) {
            const minutes = Math.floor(this.timeLeft / 60);
            const seconds = this.timeLeft % 60;
            const time = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            document.title = `${time} - ${this.modes[this.currentMode].label}`;
        }
    }
    
    openSettings() {
        // 現在の設定値を入力フィールドに設定
        this.workDurationInput.value = this.settings.workDuration;
        this.shortBreakInput.value = this.settings.shortBreakDuration;
        this.longBreakInput.value = this.settings.longBreakDuration;
        this.autoStartInput.checked = this.settings.autoStart;
        this.soundEnabledInput.checked = this.settings.soundEnabled;
        
        this.settingsModal.style.display = 'block';
    }
    
    closeSettings() {
        this.settingsModal.style.display = 'none';
    }
    
    saveSettings() {
        // 設定値を取得
        this.settings.workDuration = clampMinutes(this.workDurationInput.value, 60, 25);
        this.settings.shortBreakDuration = clampMinutes(this.shortBreakInput.value, 30, 5);
        this.settings.longBreakDuration = clampMinutes(this.longBreakInput.value, 60, 15);
        this.settings.autoStart = this.autoStartInput.checked;
        this.settings.soundEnabled = this.soundEnabledInput.checked;
        
        // モードの時間を更新
        this.modes.work.duration = this.settings.workDuration;
        this.modes['short-break'].duration = this.settings.shortBreakDuration;
        this.modes['long-break'].duration = this.settings.longBreakDuration;
        
        // 現在のタイマーが停止中の場合、時間を更新
        if (!this.isRunning) {
            this.timeLeft = this.modes[this.currentMode].duration * 60;
            this.totalTime = this.timeLeft;
            this.updateDisplay();
            this.updateProgressRing();
        }
        
        // ローカルストレージに保存
        try {
            localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(this.settings));
        } catch (error) {
            // 保存できない環境（プライベートモード等）でもタイマーは使える
        }
        
        this.closeSettings();
        this.showNotification('設定を保存しました');
    }
    
    loadSettings() {
        let saved = null;
        try {
            saved = JSON.parse(localStorage.getItem(STORAGE_SETTINGS) || 'null');
        } catch (error) {
            saved = null;
        }
        if (saved && typeof saved === 'object') {
            this.settings = { ...this.settings, ...saved };
            
            // モードの時間を更新
            this.modes.work.duration = this.settings.workDuration;
            this.modes['short-break'].duration = this.settings.shortBreakDuration;
            this.modes['long-break'].duration = this.settings.longBreakDuration;
            
            // 初期時間を設定
            this.timeLeft = this.modes[this.currentMode].duration * 60;
            this.totalTime = this.timeLeft;
        }
        
        // 今日の完了回数を復元（日付が変わったら 0 から）
        try {
            const savedCount = JSON.parse(localStorage.getItem(STORAGE_COUNT) || 'null');
            if (savedCount && savedCount.date === todayKey()) {
                this.sessionCount = Number(savedCount.count) || 0;
            }
        } catch (error) {
            this.sessionCount = 0;
        }
        this.sessionCountEl.textContent = this.sessionCount;
    }
    
    saveCount() {
        try {
            localStorage.setItem(STORAGE_COUNT, JSON.stringify({ date: todayKey(), count: this.sessionCount }));
        } catch (error) {
            // 保存できなくても続行
        }
    }
    
    showNotification(message) {
        this.notificationText.textContent = message;
        this.notification.classList.add('show');
        
        setTimeout(() => {
            this.notification.classList.remove('show');
        }, 3000);
    }
    
    playNotificationSound() {
        // Web Audio APIを使用して通知音を生成
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
            console.log('音声通知の再生に失敗しました:', error);
        }
    }
}

// ページ読み込み完了時にタイマーを初期化
document.addEventListener('DOMContentLoaded', () => {
    new PomodoroTimer();
});
