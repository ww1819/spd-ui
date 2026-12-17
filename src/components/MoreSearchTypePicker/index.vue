<template>
  <div class="more-search-type-picker toolbar-more-search">
    <span v-if="showLabel" class="more-search-label">{{ label }}</span>
    <el-button
      size="small"
      class="spd-btn spd-btn--secondary more-search-type-picker-btn"
      @click="openDialog"
    >
      {{ buttonText }}
      <i class="el-icon-arrow-down el-icon--right"></i>
    </el-button>

    <el-dialog
      :title="dialogTitle"
      :visible.sync="visible"
      width="520px"
      append-to-body
      custom-class="more-search-type-picker-dialog"
      @closed="onClosed"
    >
      <div class="more-search-type-picker-hint">勾选后点「确定」应用；已选条件会出现在检索区。</div>
      <el-checkbox-group v-model="draft" class="more-search-type-picker-group">
        <el-checkbox
          v-for="opt in options"
          :key="opt.value"
          :label="opt.value"
          class="more-search-type-picker-item"
        >{{ opt.label }}</el-checkbox>
      </el-checkbox-group>
      <span slot="footer" class="dialog-footer">
        <el-button size="small" @click="visible = false">取消</el-button>
        <el-button size="small" @click="selectAll">全选</el-button>
        <el-button size="small" @click="clearAll">清空</el-button>
        <el-button type="primary" size="small" @click="confirm">确定</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
/**
 * 更多检索维度选择：弹窗多选（替代悬停下拉）
 */
export default {
  name: 'MoreSearchTypePicker',
  props: {
    value: {
      type: Array,
      default: () => []
    },
    options: {
      type: Array,
      default: () => []
    },
    label: {
      type: String,
      default: '更多检索'
    },
    showLabel: {
      type: Boolean,
      default: true
    },
    placeholder: {
      type: String,
      default: '选择检索条件'
    },
    dialogTitle: {
      type: String,
      default: '选择检索条件'
    }
  },
  data() {
    return {
      visible: false,
      draft: []
    };
  },
  computed: {
    buttonText() {
      const n = Array.isArray(this.value) ? this.value.length : 0;
      return n > 0 ? `${this.placeholder}（${n}）` : this.placeholder;
    }
  },
  methods: {
    allowSet() {
      return new Set((this.options || []).map(o => o.value));
    },
    openDialog() {
      const allow = this.allowSet();
      const cur = Array.isArray(this.value) ? this.value.filter(v => allow.has(v)) : [];
      this.draft = cur.slice();
      this.visible = true;
    },
    selectAll() {
      this.draft = (this.options || []).map(o => o.value);
    },
    clearAll() {
      this.draft = [];
    },
    confirm() {
      const allow = this.allowSet();
      const next = (Array.isArray(this.draft) ? this.draft : []).filter(v => allow.has(v));
      this.$emit('input', next);
      this.$emit('change', next);
      this.visible = false;
    },
    onClosed() {
      this.draft = [];
    }
  }
};
</script>

<style scoped>
.more-search-type-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.more-search-type-picker-btn {
  min-width: 140px;
}
</style>

<style>
.more-search-type-picker-hint {
  margin: 0 0 12px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.4;
}
.more-search-type-picker-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 4px;
  max-height: 360px;
  overflow: auto;
}
.more-search-type-picker-item {
  width: 33.33%;
  margin-right: 0 !important;
  min-width: 140px;
  box-sizing: border-box;
  padding-right: 8px;
}
</style>
