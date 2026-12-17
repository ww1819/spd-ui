<template>
  <div class="more-search-bar">
    <el-row class="query-row-more">
      <el-col :span="24">
        <el-form-item class="query-item-inline more-search-item">
          <div class="more-search-row more-search-picker-row">
            <more-search-type-picker
              v-if="showPicker"
              :value="value"
              :options="options"
              :label="label"
              :placeholder="placeholder"
              :dialog-title="dialogTitle"
              @input="onTypesInput"
              @change="onTypesChange"
            />
            <div v-if="$slots.default" class="more-search-fields-inline">
              <slot :types="value" />
            </div>
            <el-button
              v-if="showSave"
              size="small"
              class="spd-btn spd-btn--secondary more-search-save-btn"
              @click="saveDefaults"
            >{{ saveText }}</el-button>
            <template v-if="showSearchActions">
              <el-button
                type="primary"
                size="small"
                class="spd-btn spd-btn--primary"
                @click="$emit('search')"
              >搜索</el-button>
              <el-button
                size="small"
                class="spd-btn spd-btn--secondary"
                @click="$emit('reset')"
              >重置</el-button>
            </template>
            <slot name="actions" />
          </div>
        </el-form-item>
      </el-col>
    </el-row>
  </div>
</template>

<script>
/**
 * 更多检索壳：维度多选（弹窗）+ 可选保存默认 + 搜索/重置 + 条件字段插槽
 */
export default {
  name: 'MoreSearchBar',
  props: {
    value: {
      type: Array,
      default: () => []
    },
    options: {
      type: Array,
      default: () => []
    },
    storageKey: {
      type: String,
      default: ''
    },
    defaultTypes: {
      type: Array,
      default: () => []
    },
    label: {
      type: String,
      default: '更多检索'
    },
    placeholder: {
      type: String,
      default: '选择检索条件'
    },
    dialogTitle: {
      type: String,
      default: '选择检索条件'
    },
    saveText: {
      type: String,
      default: '保存为默认显示条件'
    },
    showSave: {
      type: Boolean,
      default: true
    },
    showPicker: {
      type: Boolean,
      default: true
    },
    showSearchActions: {
      type: Boolean,
      default: true
    },
    autoLoad: {
      type: Boolean,
      default: true
    }
  },
  mounted() {
    if (!this.autoLoad) return;
    if (Array.isArray(this.value) && this.value.length) return;
    const loaded = this.loadDefaults();
    if (loaded.length) {
      this.$emit('input', loaded);
      this.$emit('change', loaded);
    }
  },
  methods: {
    onTypesInput(val) {
      this.$emit('input', val);
    },
    onTypesChange(val) {
      this.$emit('change', val);
    },
    allowSet() {
      return new Set((this.options || []).map(o => o.value));
    },
    loadDefaults() {
      const fallback = Array.isArray(this.defaultTypes) ? this.defaultTypes.slice() : [];
      if (!this.storageKey) return fallback;
      try {
        const raw = localStorage.getItem(this.storageKey);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return fallback;
        const allow = this.allowSet();
        const cleaned = parsed.filter(v => allow.has(v));
        return cleaned.length ? cleaned : fallback;
      } catch (e) {
        return fallback;
      }
    },
    saveDefaults() {
      if (!this.storageKey) {
        this.$modal && this.$modal.msgWarning('未配置存储键，无法保存默认条件');
        return;
      }
      const types = Array.isArray(this.value) ? this.value.slice() : [];
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(types));
        this.$modal && this.$modal.msgSuccess('已保存为默认显示条件');
        this.$emit('save-defaults', types);
      } catch (e) {
        this.$modal && this.$modal.msgError('保存失败，请检查浏览器是否禁用本地存储');
      }
    }
  }
};
</script>
