// Lógica para la aplicación de calendario de ciclismo
document.addEventListener('DOMContentLoaded', () => {
    const calendarEl = document.getElementById('calendar');
    const currentMonthEl = document.getElementById('current-month');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const exportBtn = document.getElementById('export-data');
    const importBtn = document.getElementById('import-data');
    const importFileEl = document.getElementById('import-file');

    let currentDate = new Date();
    let dayStates = new Map();

    function loadDayStates() {
        const savedDays = localStorage.getItem('dayStates');
        if (savedDays) {
            dayStates = new Map(JSON.parse(savedDays));
        }
    }

    function saveDayStates() {
        localStorage.setItem('dayStates', JSON.stringify(Array.from(dayStates)));
    }

    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        calendarEl.innerHTML = '';
        currentMonthEl.textContent = `${currentDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' })}`;

        const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        weekdays.forEach(day => {
            const dayEl = document.createElement('div');
            dayEl.classList.add('weekday');
            dayEl.textContent = day;
            calendarEl.appendChild(dayEl);
        });

        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
            const day = new Date(year, month, i);
            const dayString = day.toISOString().split('T')[0];
            const dayEl = document.createElement('div');
            dayEl.classList.add('day');
            dayEl.textContent = i;
            dayEl.dataset.date = dayString;

            const dayState = dayStates.get(dayString);
            if (dayState) {
                dayEl.classList.add(`state-${dayState}`);
            }

            if (i === 1) {
                dayEl.style.gridColumnStart = firstDayOfMonth.getDay() + 1;
            }

            calendarEl.appendChild(dayEl);
        }
    }

    function handleDayClick(event) {
        if (!event.target.classList.contains('day')) return;

        const date = event.target.dataset.date;
        const currentState = dayStates.get(date) || ''; // '' for neutral
        const states = ['', 'verde', 'rojo', 'cruz']; // Define the cycle of states
        const currentIndex = states.indexOf(currentState);
        const nextIndex = (currentIndex + 1) % states.length;
        const nextState = states[nextIndex];

        // Remove existing state classes
        states.forEach(state => {
            if (state !== '') {
                event.target.classList.remove(`state-${state}`);
            }
        });

        if (nextState === '') {
            dayStates.delete(date);
        } else {
            dayStates.set(date, nextState);
            event.target.classList.add(`state-${nextState}`);
        }
        saveDayStates();
    }

    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    calendarEl.addEventListener('click', handleDayClick);

    exportBtn.addEventListener('click', () => {
        const data = JSON.stringify(Array.from(dayStates));
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bike-calendar-data.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    importBtn.addEventListener('click', () => {
        importFileEl.click();
    });

    importFileEl.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                if (!Array.isArray(importedData)) {
                    throw new Error("El archivo no tiene el formato esperado.");
                }
                dayStates = new Map(importedData);
                saveDayStates();
                renderCalendar();
                alert('Datos importados con éxito.');
            } catch (error) {
                alert(`Error al importar el archivo: ${error.message}`);
            }
        };
        reader.readAsText(file);
        // Reset file input
        importFileEl.value = '';
    });


    // Carga inicial
    loadDayStates();
    renderCalendar();
});
