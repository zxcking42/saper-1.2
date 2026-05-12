// ============================================================
// ИГРА САПЁР - ПОЛНАЯ ВЕРСИЯ
// + Каскадное открытие пустых клеток
// + Режим "Своя игра"
// + Таблица рекордов (localStorage)
// ============================================================

// ------------------ КЛАСС ЯЧЕЙКИ ------------------
class Cell {
    constructor() {
        this.isMine = false;
        this.isRevealed = false;
        this.isFlagged = false;
        this.neighborMines = 0;
    }
}

// ------------------ КЛАСС ИГРОВОГО ПОЛЯ ------------------
class Board {
    constructor(rows, cols, mineCount) {
        this.rows = rows;
        this.cols = cols;
        this.mineCount = mineCount;
        this.cells = [];
        this.firstMove = true;
        this.initEmpty();
    }

    initEmpty() {
        this.cells = [];
        for (let i = 0; i < this.rows; i++) {
            this.cells[i] = [];
            for (let j = 0; j < this.cols; j++) {
                this.cells[i][j] = new Cell();
            }
        }
    }

    // Расстановка мин с защитой первого хода
    placeMines(firstRow, firstCol) {
        const safePositions = new Set();
        safePositions.add(`${firstRow},${firstCol}`);
        
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = firstRow + dr;
                const nc = firstCol + dc;
                if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
                    safePositions.add(`${nr},${nc}`);
                }
            }
        }

        let minesPlaced = 0;
        while (minesPlaced < this.mineCount) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);
            const key = `${row},${col}`;
            
            if (!this.cells[row][col].isMine && !safePositions.has(key)) {
                this.cells[row][col].isMine = true;
                minesPlaced++;
            }
        }
        
        this.calculateNeighbors();
    }

    // Вычисление количества мин вокруг каждой клетки
    calculateNeighbors() {
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < this.cols; j++) {
                if (this.cells[i][j].isMine) continue;
                
                let count = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        const ni = i + dr;
                        const nj = j + dc;
                        if (ni >= 0 && ni < this.rows && nj >= 0 && nj < this.cols) {
                            if (this.cells[ni][nj].isMine) count++;
                        }
                    }
                }
                this.cells[i][j].neighborMines = count;
            }
        }
    }

    // Открытие клетки (с каскадным открытием пустых)
    revealCell(row, col) {
        const cell = this.cells[row][col];
        
        if (cell.isRevealed || cell.isFlagged) return "ok";
        
        cell.isRevealed = true;
        
        if (cell.isMine) return "mine";
        
        // КАСКАДНОЕ ОТКРЫТИЕ: если клетка пустая (0 мин вокруг)
        if (cell.neighborMines === 0) {
            this.revealEmptyArea(row, col);
        }
        
        if (this.checkWin()) return "win";
        
        return "ok";
    }

    // Рекурсивное открытие пустой области (как в оригинальном Сапёре)
    revealEmptyArea(row, col) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
                    const neighbor = this.cells[nr][nc];
                    if (!neighbor.isRevealed && !neighbor.isFlagged && !neighbor.isMine) {
                        neighbor.isRevealed = true;
                        if (neighbor.neighborMines === 0) {
                            this.revealEmptyArea(nr, nc);
                        }
                    }
                }
            }
        }
    }

    toggleFlag(row, col) {
        const cell = this.cells[row][col];
        if (!cell.isRevealed) {
            cell.isFlagged = !cell.isFlagged;
            return true;
        }
        return false;
    }

    checkWin() {
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < this.cols; j++) {
                const cell = this.cells[i][j];
                if (!cell.isMine && !cell.isRevealed) return false;
            }
        }
        return true;
    }

    getRemainingMines() {
        let flagged = 0;
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < this.cols; j++) {
                if (this.cells[i][j].isFlagged) flagged++;
            }
        }
        return this.mineCount - flagged;
    }

    revealAllMines() {
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < this.cols; j++) {
                if (this.cells[i][j].isMine) {
                    this.cells[i][j].isRevealed = true;
                }
            }
        }
    }
}

// ------------------ КЛАСС УПРАВЛЕНИЯ ИГРОЙ ------------------
class Game {
    constructor() {
        this.difficulties = {
            beginner: { rows: 9, cols: 9, mines: 10, name: "Новичок" },
            intermediate: { rows: 16, cols: 16, mines: 40, name: "Любитель" },
            expert: { rows: 16, cols: 30, mines: 99, name: "Профессионал" }
        };
        this.currentDifficulty = "beginner";
        this.currentCustomParams = null;
        this.board = null;
        this.isGameOver = false;
        this.isWin = false;
        this.timerStarted = false;
        this.firstMove = true;
        this.timeElapsed = 0;
        this.timerInterval = null;
        
        this.initNewGame();
    }

    initNewGame() {
        let params;
        if (this.currentCustomParams) {
            params = this.currentCustomParams;
        } else {
            params = this.difficulties[this.currentDifficulty];
        }
        this.board = new Board(params.rows, params.cols, params.mines);
        this.isGameOver = false;
        this.isWin = false;
        this.timerStarted = false;
        this.firstMove = true;
        this.timeElapsed = 0;
        this.stopTimer();
        this.updateTimerDisplay();
    }

    startCustomGame(width, height, mines) {
        this.currentCustomParams = { rows: height, cols: width, mines: mines };
        this.initNewGame();
        return true;
    }

    setDifficulty(difficulty) {
        this.currentCustomParams = null;
        this.currentDifficulty = difficulty;
        this.initNewGame();
    }

    makeMove(row, col, isRightClick = false) {
        if (this.isGameOver) return "game_over";
        
        if (isRightClick) {
            this.board.toggleFlag(row, col);
            return "flag";
        }
        
        if (this.firstMove) {
            this.board.placeMines(row, col);
            this.firstMove = false;
            this.startTimer();
        }
        
        const result = this.board.revealCell(row, col);
        
        if (result === "mine") {
            this.isGameOver = true;
            this.isWin = false;
            this.stopTimer();
            this.board.revealAllMines();
            return "mine";
        }
        
        if (result === "win") {
            this.isGameOver = true;
            this.isWin = true;
            this.stopTimer();
            this.saveRecordIfNeeded();
            return "win";
        }
        
        return "ok";
    }

    getDifficultyName() {
        if (this.currentCustomParams) {
            return `Своя (${this.board.cols}x${this.board.rows}, ${this.board.mineCount} мин)`;
        }
        return this.difficulties[this.currentDifficulty].name;
    }

    saveRecordIfNeeded() {
        const difficultyName = this.getDifficultyName();
        const records = this.loadRecords();
        const currentBest = records[difficultyName]?.bestTime;
        
        if (currentBest === undefined || this.timeElapsed < currentBest) {
            records[difficultyName] = {
                bestTime: this.timeElapsed,
                date: new Date().toLocaleString(),
                params: this.currentCustomParams ? 
                    `${this.board.cols}x${this.board.rows}, ${this.board.mineCount} мин` : 
                    this.difficulties[this.currentDifficulty].name
            };
            this.saveRecords(records);
            return true;
        }
        return false;
    }

    loadRecords() {
        const saved = localStorage.getItem("minesweeper_records");
        return saved ? JSON.parse(saved) : {};
    }

    saveRecords(records) {
        localStorage.setItem("minesweeper_records", JSON.stringify(records));
    }

    getRecords() {
        return this.loadRecords();
    }

    clearRecords() {
        localStorage.removeItem("minesweeper_records");
    }

    getRemainingMines() {
        return this.board ? this.board.getRemainingMines() : 0;
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerStarted = true;
        this.timerInterval = setInterval(() => {
            if (this.timerStarted && !this.isGameOver) {
                this.timeElapsed++;
                this.updateTimerDisplay();
            }
        }, 1000);
    }

    stopTimer() {
        this.timerStarted = false;
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateTimerDisplay() {
        const timerElement = document.getElementById("timer");
        if (timerElement) {
            timerElement.textContent = String(this.timeElapsed).padStart(3, "0");
        }
    }

    getCellState(row, col) {
        if (!this.board) return null;
        const cell = this.board.cells[row][col];
        return {
            isRevealed: cell.isRevealed,
            isFlagged: cell.isFlagged,
            isMine: cell.isMine && this.isGameOver,
            neighborMines: cell.neighborMines
        };
    }
}

// ------------------ ГРАФИЧЕСКИЙ ИНТЕРФЕЙС ------------------
class MinesweeperUI {
    constructor() {
        this.game = new Game();
        this.boardElement = document.getElementById("board");
        this.minesCountElement = document.getElementById("minesCount");
        this.resetButton = document.getElementById("resetButton");
        
        this.init();
        this.setupModals();
    }

    init() {
        this.renderBoard();
        this.updateMinesDisplay();
        this.setupEventListeners();
        this.setupDifficultyButtons();
    }

    renderBoard() {
        if (!this.game.board) return;
        
        this.boardElement.innerHTML = "";
        const board = this.game.board;
        
        for (let i = 0; i < board.rows; i++) {
            const row = document.createElement("div");
            row.className = "row";
            
            for (let j = 0; j < board.cols; j++) {
                const cell = document.createElement("div");
                cell.className = "cell";
                cell.dataset.row = i;
                cell.dataset.col = j;
                
                this.updateCellDisplay(cell, i, j);
                
                row.appendChild(cell);
            }
            this.boardElement.appendChild(row);
        }
    }

    updateCellDisplay(cellElement, row, col) {
        const cell = this.game.board.cells[row][col];
        
        cellElement.classList.remove("revealed", "flagged");
        cellElement.removeAttribute("data-value");
        cellElement.textContent = "";
        
        if (cell.isRevealed) {
            cellElement.classList.add("revealed");
            if (cell.isMine && this.game.isGameOver) {
                cellElement.textContent = "💣";
            } else if (cell.neighborMines > 0) {
                cellElement.textContent = cell.neighborMines;
                cellElement.setAttribute("data-value", cell.neighborMines);
            }
        } else if (cell.isFlagged) {
            cellElement.classList.add("flagged");
        }
    }

    updateMinesDisplay() {
        this.minesCountElement.textContent = this.game.getRemainingMines();
    }

    setupEventListeners() {
        this.boardElement.addEventListener("click", (e) => {
            let target = e.target;
            while (target && !target.classList?.contains("cell")) {
                target = target.parentElement;
            }
            if (!target) return;
            
            const row = parseInt(target.dataset.row);
            const col = parseInt(target.dataset.col);
            
            const result = this.game.makeMove(row, col, false);
            this.handleMoveResult(result, row, col);
        });
        
        this.boardElement.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            let target = e.target;
            while (target && !target.classList?.contains("cell")) {
                target = target.parentElement;
            }
            if (!target) return;
            
            const row = parseInt(target.dataset.row);
            const col = parseInt(target.dataset.col);
            
            this.game.makeMove(row, col, true);
            this.updateCellDisplay(target, row, col);
            this.updateMinesDisplay();
        });
        
        this.resetButton.addEventListener("click", () => {
            this.game.initNewGame();
            this.renderBoard();
            this.updateMinesDisplay();
        });
    }

    setupDifficultyButtons() {
        const buttons = document.querySelectorAll(".difficulty button[data-diff]");
        buttons.forEach(btn => {
            btn.addEventListener("click", () => {
                const difficulty = btn.dataset.diff;
                this.game.setDifficulty(difficulty);
                buttons.forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                this.renderBoard();
                this.updateMinesDisplay();
                
                const customBtn = document.querySelector("#customGameBtn");
                if (customBtn) customBtn.classList.remove("active");
            });
        });
    }

    setupModals() {
        // Модальное окно "Своя игра"
        const modal = document.getElementById("customModal");
        const customBtn = document.getElementById("customGameBtn");
        const closeBtn = document.querySelector(".close");
        const startBtn = document.getElementById("startCustomGame");
        
        if (customBtn) {
            customBtn.addEventListener("click", () => {
                modal.style.display = "block";
            });
        }
        
        if (closeBtn) {
            closeBtn.addEventListener("click", () => {
                modal.style.display = "none";
            });
        }
        
        if (startBtn) {
            startBtn.addEventListener("click", () => {
                const width = parseInt(document.getElementById("customWidth").value);
                const height = parseInt(document.getElementById("customHeight").value);
                let mines = parseInt(document.getElementById("customMines").value);
                
                const maxMines = width * height - 1;
                if (mines > maxMines) mines = maxMines;
                if (mines < 1) mines = 1;
                
                this.game.startCustomGame(width, height, mines);
                this.renderBoard();
                this.updateMinesDisplay();
                modal.style.display = "none";
                
                const diffBtns = document.querySelectorAll(".difficulty button[data-diff]");
                diffBtns.forEach(b => b.classList.remove("active"));
                if (customBtn) customBtn.classList.add("active");
            });
        }
        
        // Модальное окно рекордов
        const recordsModal = document.getElementById("recordsModal");
        const recordsBtn = document.getElementById("showRecordsBtn");
        const closeRecordBtn = document.querySelector(".close-record");
        const clearBtn = document.getElementById("clearRecordsBtn");
        
        if (recordsBtn) {
            recordsBtn.addEventListener("click", () => {
                this.updateRecordsTable();
                recordsModal.style.display = "block";
            });
        }
        
        if (closeRecordBtn) {
            closeRecordBtn.addEventListener("click", () => {
                recordsModal.style.display = "none";
            });
        }
        
        if (clearBtn) {
            clearBtn.addEventListener("click", () => {
                if (confirm("Сбросить все рекорды?")) {
                    this.game.clearRecords();
                    this.updateRecordsTable();
                }
            });
        }
        
        window.addEventListener("click", (e) => {
            if (e.target === modal) modal.style.display = "none";
            if (e.target === recordsModal) recordsModal.style.display = "none";
        });
    }

    updateRecordsTable() {
        const records = this.game.getRecords();
        const container = document.getElementById("recordsTable");
        
        if (Object.keys(records).length === 0) {
            container.innerHTML = "<p>Пока нет рекордов. Сыграйте в игру!</p>";
            return;
        }
        
        let html = "";
        const sorted = Object.entries(records).sort((a, b) => a[1].bestTime - b[1].bestTime);
        
        for (const [name, data] of sorted) {
            const minutes = Math.floor(data.bestTime / 60);
            const seconds = data.bestTime % 60;
            const timeStr = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
            
            html += `
                <div class="record-row">
                    <strong>${name}</strong>
                    <span>⏱️ ${timeStr}</span>
                    <span>📅 ${data.date}</span>
                </div>
            `;
        }
        
        container.innerHTML = html;
    }

    handleMoveResult(result, row, col) {
        const cellElement = document.querySelector(`.cell[data-row='${row}'][data-col='${col}']`);
        this.renderBoard();
        
        if (result === "mine") {
            setTimeout(() => alert("💥 ВЗРЫВ! Вы проиграли!"), 50);
        } else if (result === "win") {
            const time = this.game.timeElapsed;
            const minutes = Math.floor(time / 60);
            const seconds = time % 60;
            setTimeout(() => {
                alert(`🏆 ПОБЕДА! Ваше время: ${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
                this.updateRecordsTable();
            }, 50);
        }
        
        this.updateMinesDisplay();
    }
}

// Запуск игры
document.addEventListener("DOMContentLoaded", () => {
    new MinesweeperUI();
});