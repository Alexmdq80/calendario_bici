// Lógica para la aplicación de calendario de ciclismo
document.addEventListener('DOMContentLoaded', () => {
    const calendarEl = document.getElementById('calendar');
    const currentMonthEl = document.getElementById('current-month');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');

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

    // Carga inicial
    loadBikeDays();
    renderCalendar();
});
