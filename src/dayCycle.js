/**
 * dayCycle.js
 * Controla el avance del reloj orbital, el cambio de días, el cumplimiento de cuotas
 * y el balance de créditos y auditorías.
 */

import rulesData from './data/rules.json' with { type: 'json' };

export class DayCycleManager {
  constructor(database, onDayCompleteCallback) {
    this.db = database;
    this.onDayComplete = onDayCompleteCallback;
    this.currentDay = 1;
    this.maxDays = 5;
    this.processedToday = 0;
    this.quotaToday = 4;
    this.penaltiesCountToday = 0;
    this.dayTargetDate = '2348-10-22';
  }

  startDay(dayNumber) {
    this.currentDay = dayNumber;
    const directive = rulesData.dailyDirectives[String(dayNumber)] || rulesData.dailyDirectives["1"];
    this.quotaToday = directive.quota;
    this.dayTargetDate = directive.targetDate;
    this.processedToday = 0;
    this.penaltiesCountToday = 0;
    return directive;
  }

  incrementProcessed() {
    this.processedToday++;
    const isQuotaMet = this.processedToday >= this.quotaToday;
    return {
      processed: this.processedToday,
      quota: this.quotaToday,
      isQuotaMet
    };
  }

  recordPenalty() {
    this.penaltiesCountToday++;
  }

  isDayFinished() {
    return this.processedToday >= this.quotaToday;
  }

  hasReachedFinalDay() {
    return this.currentDay >= this.maxDays;
  }
}
