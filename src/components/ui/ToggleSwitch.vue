<template>
  <!-- Wrapper span allows inline or block usage without breaking layout -->
  <span
    class="inline-flex"
    :class="wrapperClass"
    @keydown.space.prevent="toggleViaKeyboard"
    @keydown.enter.prevent="toggleViaKeyboard"
  >
    <button
      ref="btnRef"
      type="button"
      role="switch"
      :aria-checked="isOn.toString()"
      :aria-label="ariaLabelComputed"
      :disabled="disabled || loading"
      :data-on="isOn"
      :data-size="size"
      :data-variant="variant"
      :class="[
        baseClass,
        sizeClasses[size],
        variantClasses[variant],
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
        loading ? 'relative' : '',
      ]"
      @click="onClick"
      @focus="emit('focus')"
      @blur="emit('blur')"
    >
      <!-- Track background (purely decorative, but we keep for styling hooks) -->
      <span
        class="absolute inset-0 rounded-full transition-colors duration-200"
        :class="[
          isOn
            ? onTrackClasses[variant] || onTrackClasses.default
            : offTrackClasses[variant] || offTrackClasses.default,
        ]"
        aria-hidden="true"
      ></span>

      <!-- Optional loading spinner -->
      <span
        v-if="loading"
        class="absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <svg class="animate-spin text-white/80 h-[55%] w-[55%]" viewBox="0 0 24 24" fill="none">
          <circle
            class="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            stroke-width="4"
          />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z" />
        </svg>
      </span>

      <!-- Thumb -->
      <span
        class="absolute rounded-full bg-white shadow transition-transform duration-200 will-change-transform"
        :class="[
          thumbBaseClass,
          thumbSizeClasses[size],
          isOn ? thumbTranslateOn[size] : thumbTranslateOff[size],
        ]"
        aria-hidden="true"
      ></span>

      <!-- Visually hidden text for screen readers if both labels provided -->
      <span v-if="srText" class="sr-only">{{ srText }}</span>
    </button>

    <!-- Optional inline label slot / prop area -->
    <span
      v-if="$slots.label || label"
      class="ml-2 select-none text-sm leading-tight"
      :class="[disabled ? 'text-neutral-500' : 'text-neutral-700']"
      @click="focusButton"
    >
      <slot name="label">{{ label }}</slot>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

type Size = 'sm' | 'md' | 'lg'
type Variant = 'primary' | 'neutral' | 'danger' | 'success'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    disabled?: boolean
    loading?: boolean
    size?: Size
    variant?: Variant
    label?: string
    labelOn?: string
    labelOff?: string
    ariaLabel?: string
    /** If true, pressing Space/Enter on wrapper parent toggles as well (already enabled) */
    keyboardToggle?: boolean
    /** Custom classes on wrapper */
    wrapperClass?: string | string[] | Record<string, boolean>
  }>(),
  {
    modelValue: false,
    disabled: false,
    loading: false,
    size: 'md',
    variant: 'primary',
    label: '',
    labelOn: '',
    labelOff: '',
    ariaLabel: '',
    keyboardToggle: true,
    wrapperClass: '',
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'change', value: boolean): void
  (e: 'focus'): void
  (e: 'blur'): void
}>()

const isOn = ref<boolean>(props.modelValue)
watch(
  () => props.modelValue,
  (v) => {
    if (v !== isOn.value) isOn.value = v
  }
)

function toggle() {
  if (props.disabled || props.loading) return
  const next = !isOn.value
  isOn.value = next
  emit('update:modelValue', next)
  emit('change', next)
}

function onClick() {
  toggle()
}

function toggleViaKeyboard() {
  if (!props.keyboardToggle) return
  toggle()
  focusButton()
}

const btnRef = ref<HTMLButtonElement | null>(null)
function focusButton() {
  btnRef.value?.focus()
}

const ariaLabelComputed = computed(() => {
  if (props.ariaLabel) return props.ariaLabel
  if (isOn.value && props.labelOn) return props.labelOn
  if (!isOn.value && props.labelOff) return props.labelOff
  if (props.label) return props.label
  return 'Interruptor'
})

const srText = computed(() => {
  if (isOn.value && props.labelOn) return props.labelOn
  if (!isOn.value && props.labelOff) return props.labelOff
  return ''
})

/* -----------------------------
 * Classes / styling maps
 * --------------------------- */
const baseClass =
  'relative inline-flex items-center justify-start rounded-full transition-colors outline-none focus-visible:ring-2 ring-offset-0 ring-blue-500/50'

const sizeClasses: Record<Size, string> = {
  sm: 'h-5 w-9',
  md: 'h-6 w-11',
  lg: 'h-7 w-14',
}

const thumbBaseClass = 'pointer-events-none block'

const thumbSizeClasses: Record<Size, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
}

/* Translate distances (approx) */
const thumbTranslateOff: Record<Size, string> = {
  sm: 'translate-x-0.5',
  md: 'translate-x-0.5',
  lg: 'translate-x-0.5',
}
const thumbTranslateOn: Record<Size, string> = {
  sm: 'translate-x-[1.1rem]',
  md: 'translate-x-[1.35rem]',
  lg: 'translate-x-[1.85rem]',
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-neutral-300 data-[on=true]:bg-blue-600',

  neutral: 'bg-neutral-300 data-[on=true]:bg-neutral-500',
  danger: 'bg-neutral-300 data-[on=true]:bg-red-600',
  success: 'bg-neutral-300 data-[on=true]:bg-emerald-600',
}

/**
 * Fine tune track overlay color if needed (unused directly; leaving for extension).
 * Provided as fallback if you want separate class sets; currently handled by variantClasses.
 */
const onTrackClasses: Record<string, string> = {
  default: '',
  primary: '',
  danger: '',
  success: '',
  neutral: '',
}

const offTrackClasses: Record<string, string> = {
  default: '',
  primary: '',
  danger: '',
  success: '',
  neutral: '',
}
</script>

<style scoped>
/* Screen reader only helper */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* Disable default outline inside Firefox for buttons, relying on focus-visible + ring */
button::-moz-focus-inner {
  border: 0;
}

/* Provide a subtle pressed state (optional) */
button:active:not(:disabled):not([aria-checked='false']) {
  filter: brightness(0.95);
}
</style>
