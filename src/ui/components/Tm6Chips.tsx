import { formatSpeed, formatTemperature, formatTime, type Tm6Settings } from '../../domain/recipe';
import { Icon } from './Icon';

/** Programación de la TM6 en "pastillas", como en la cocina guiada. */
export function Tm6Chips({ tm6, large = false }: { tm6: Tm6Settings; large?: boolean }) {
  const size = large ? 26 : 16;
  return (
    <div className={large ? 'tm6-chips tm6-chips--large' : 'tm6-chips'}>
      {tm6.mode && <span className="chip chip--mode">{tm6.mode}</span>}
      {tm6.timeSeconds !== null && (
        <span className="chip">
          <Icon name="timer" size={size} />
          {formatTime(tm6.timeSeconds)}
        </span>
      )}
      {tm6.temperature !== null && (
        <span className="chip">
          <Icon name="thermometer" size={size} />
          {formatTemperature(tm6.temperature)}
        </span>
      )}
      {tm6.speed !== null && (
        <span className="chip">
          <Icon name="gauge" size={size} />
          {formatSpeed(tm6.speed)}
        </span>
      )}
      {tm6.reverse && (
        <span className="chip chip--reverse">
          <Icon name="reverse" size={size} />
          Inverso
        </span>
      )}
    </div>
  );
}
