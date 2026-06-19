export default class TicketView {
  static renderTicket(ticket) {
    const formattedDate = new Date(ticket.created)
      .toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      .replace(',', '');

    // Если у тикета есть путь к файлу, создаем HTML для картинки
    const fileHtml = ticket.path
      ? `<div class="ticket-file">
           <img src="http://localhost:7070${ticket.path}" alt="attachment" style="max-width: 150px; display: block; margin: 10px 0;">
         </div>`
      : '';

    return `
      <div class="ticket" data-id="${ticket.id}">
        <div class="ticket-header">
          <div class="ticket-status ${ticket.status ? 'done' : ''}">
            ${ticket.status ? '✓' : ''}
          </div>
          <div class="ticket-name">${ticket.name}</div>
          <div class="ticket-date">${formattedDate}</div>
          <div class="ticket-actions">
            <button class="edit-btn">✎</button>
            <button class="delete-btn">✗</button>
          </div>
        </div>
        
        ${fileHtml}
        
        <div class="ticket-description hidden"></div>
      </div>
    `;
  }
}
