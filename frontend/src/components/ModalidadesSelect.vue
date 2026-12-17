<template>
  <!-- Escolha de várias modalidades: a lista fica aberta, cada opção tem caixinha de marcar e o campo mostra os nomes escolhidos. -->
  <q-select :model-value="modelValue" :options="options" option-value="id" option-label="nome" emit-value map-options multiple
    popup-no-route-dismiss clearable :dense="dense" options-dense outlined :label="label" :display-value="resumo"
    @update:model-value="(v) => emit('update:modelValue', v ?? [])">
    <template #option="{ itemProps, opt, selected, toggleOption }">
      <q-item v-bind="itemProps">
        <q-item-section side><q-checkbox :model-value="selected" dense @update:model-value="toggleOption(opt)" /></q-item-section>
        <q-item-section><q-item-label>{{ opt.nome }}</q-item-label></q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  options: { type: Array, default: () => [] },
  label: { type: String, default: 'Modalidade' },
  dense: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue']);
const resumo = computed(() => {
  const nomes = (props.modelValue ?? []).map((id) => props.options.find((o) => o.id === id)?.nome).filter(Boolean);
  if (!nomes.length) return '';
  if (nomes.length === 1) return nomes[0];
  // Várias: nomes curtos, com a quantidade na frente (se o campo cortar o fim, a quantidade continua visível).
  const curto = (n) => n.replace('Dispensa de Licitação', 'Dispensa').replace(' - Eletrônica', ' eletr.').replace(' - Eletrônico', ' eletr.')
    .replace(' - Presencial', ' pres.').replace('Concorrência', 'Concorr.');
  return `${nomes.length}: ${nomes.map(curto).join(', ')}`;
});
</script>
