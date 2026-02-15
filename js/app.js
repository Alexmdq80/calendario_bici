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
    let bikeDays = new Set();

    function loadBikeDays() {
        const savedDays = localStorage.getItem('bikeDays');
        if (savedDays) {
            bikeDays = new Set(JSON.parse(savedDays));
        }
    }

    function saveBikeDays() {
        localStorage.setItem('bikeDays', JSON.stringify(Array.from(bikeDays)));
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

            if (bikeDays.has(dayString)) {
                dayEl.classList.add('bike-day');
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
        if (bikeDays.has(date)) {
            bikeDays.delete(date);
            event.target.classList.remove('bike-day');
        } else {
            bikeDays.add(date);
            event.target.classList.add('bike-day');
        }
        saveBikeDays();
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
        const data = JSON.stringify(Array.from(bikeDays));
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bike-days-backup.json';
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
                bikeDays = new Set(importedData);
                saveBikeDays();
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
    loadBikeDays();
    renderCalendar();
});
