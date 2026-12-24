import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg';

export default createVuetify({
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  defaults: {
    VTextField: { variant: 'outlined', density: 'comfortable', hideDetails: 'auto' },
  },
  theme: {
    defaultTheme: 'system',
    themes: {
      light: {
        colors: {
          primary: '#4b4dae', bar: '#23243a', werewolf: '#b3261e', villager: '#2b6e30', loner: '#855300',
        },
      },
      dark: {
        colors: {
          primary: '#b9baff', bar: '#23243a', werewolf: '#ff9d94', villager: '#8fd694', loner: '#ffc66e',
        },
      },
    },
  },
});
