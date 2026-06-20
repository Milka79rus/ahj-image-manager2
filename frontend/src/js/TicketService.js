/* eslint-disable no-console, no-alert */
export default class TicketService {
  constructor() {
    this.baseUrl = 'http://localhost:7070/';
  }

  async list(callback) {
    try {
      const res = await fetch(`${this.baseUrl}tickets`);
      if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
      callback(await res.json());
    } catch (error) {
      console.error('Ошибка при получении списка:', error);
      alert('Не удалось загрузить тикеты. Проверьте соединение с сервером.');
    }
  }

  async get(id, callback) {
    try {
      const res = await fetch(`${this.baseUrl}tickets/${id}`);
      if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
      callback(await res.json());
    } catch (error) {
      console.error('Ошибка при получении тикета:', error);
      alert('Не удалось получить данные тикета.');
    }
  }

  async create(data, callback) {
    try {
      const res = await fetch(`${this.baseUrl}tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
      callback(await res.json());
    } catch (error) {
      console.error('Ошибка при создании:', error);
      alert('Ошибка при создании тикета. Попробуйте еще раз.');
    }
  }

  async update(id, data, callback) {
    try {
      const res = await fetch(`${this.baseUrl}tickets/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
      callback(await res.json());
    } catch (error) {
      console.error('Ошибка при обновлении:', error);
      alert('Не удалось сохранить изменения.');
    }
  }

  async delete(id, callback) {
    try {
      const res = await fetch(`${this.baseUrl}tickets/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
      callback();
    } catch (error) {
      console.error('Ошибка при удалении:', error);
      alert('Ошибка при удалении тикета.');
    }
  }
}
