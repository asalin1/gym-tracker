import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import { load } from './state';
import './styles.css';

render(<App />, document.getElementById('app')!);
void load();
registerSW({ immediate: true });
