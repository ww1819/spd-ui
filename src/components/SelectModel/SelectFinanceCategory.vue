<template>
  <el-select
    v-model="financeCategory"
    popper-class="select-dropdown--multiline"
    filterable
    :filter-method="filterMethod"
    clearable
    :multiple="multiple"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    :placeholder="placeholder || (multiple ? '财务分类多选' : '财务分类编码/名称/简码搜索')"
    :disabled="value2"
    no-data-text="无法选择"
    no-match-text="无法选择"
  >
    <el-option
      v-for="item in financeCategoryOptions"
      :key="item.financeCategoryId"
      :label="item.financeCategoryName"
      :value="normalizeId(item.financeCategoryId)"
    >
      <el-tooltip
        :content="item.financeCategoryName || ''"
        placement="top"
        effect="dark"
        :open-delay="250"
        popper-class="select-model-dropdown-tooltip"
      >
        <span class="select-option-label-wrap">{{ item.financeCategoryName }}</span>
      </el-tooltip>
    </el-option>
  </el-select>
</template>

<script>
import { listFinanceCategoryAll, getFinanceCategory } from "@/api/foundation/financeCategory";
import { pinyin } from "pinyin-pro";

export default {
  props: {
    value: {
      type: [Number, String, Array],
      default: null
    },
    value2: {
      type: Boolean,
      default: false
    },
    placeholder: {
      type: String,
      default: ""
    },
    multiple: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      financeCategoryOptions: [],
      allFinanceCategoryOptions: []
    };
  },
  computed: {
    financeCategory: {
      get() {
        if (this.multiple) {
          return (Array.isArray(this.value) ? this.value : []).map(v => this.normalizeId(v));
        }
        return this.normalizeId(this.value);
      },
      set(v) {
        this.$emit("input", v);
      }
    }
  },
  watch: {
    value: {
      handler() {
        this.syncSelectedOptions();
      },
      immediate: true
    }
  },
  created() {
    this.getList();
  },
  methods: {
    normalizeId(v) {
      if (v == null || v === '') return v == null ? null : '';
      if (typeof v === 'number') return v;
      const s = String(v).trim();
      if (/^\d+$/.test(s)) return Number(s);
      return s;
    },
    optionsWithSelectedOnly() {
      const all = this.allFinanceCategoryOptions || [];
      if (this.multiple) {
        const ids = Array.isArray(this.value) ? this.value : [];
        if (!ids.length) return [];
        const idSet = new Set(ids.map(v => String(v)));
        return all.filter(item => idSet.has(String(item.financeCategoryId)));
      }
      if (this.value == null || this.value === '') return [];
      const hit = all.find(item => String(item.financeCategoryId) === String(this.value));
      return hit ? [hit] : [];
    },
    syncSelectedOptions() {
      if (!this.allFinanceCategoryOptions.length) return;
      this.financeCategoryOptions = this.optionsWithSelectedOnly();
      this.ensureSelectedOption();
    },
    ensureSelectedOption() {
      if (this.multiple) {
        const ids = Array.isArray(this.value) ? this.value : [];
        ids.forEach(id => this.ensureOneSelected(id));
        return;
      }
      this.ensureOneSelected(this.value);
    },
    ensureOneSelected(id) {
      if (id == null || id === '') return;
      const exists = (this.financeCategoryOptions || []).some(
        item => String(item.financeCategoryId) === String(id)
      );
      if (exists) return;
      const hit = (this.allFinanceCategoryOptions || []).find(
        item => String(item.financeCategoryId) === String(id)
      );
      if (hit) {
        this.financeCategoryOptions = [hit, ...(this.financeCategoryOptions || [])];
        return;
      }
      getFinanceCategory(id).then(response => {
        const row = response && response.data ? response.data : response;
        if (row && row.financeCategoryId != null) {
          this.allFinanceCategoryOptions = [
            row,
            ...(this.allFinanceCategoryOptions || []).filter(
              i => String(i.financeCategoryId) !== String(row.financeCategoryId)
            )
          ];
          this.financeCategoryOptions = [
            row,
            ...(this.financeCategoryOptions || []).filter(
              i => String(i.financeCategoryId) !== String(row.financeCategoryId)
            )
          ];
        }
      }).catch(() => {});
    },
    getList() {
      listFinanceCategoryAll().then(response => {
        this.allFinanceCategoryOptions = Array.isArray(response)
          ? response
          : (response && response.data) || [];
        this.syncSelectedOptions();
      }).catch(() => {});
    },
    filterMethod(query) {
      if (!query || !String(query).trim()) {
        this.financeCategoryOptions = this.optionsWithSelectedOnly();
        this.ensureSelectedOption();
        return;
      }
      const q = query.trim().toUpperCase();
      this.financeCategoryOptions = this.allFinanceCategoryOptions.filter(item => {
        const code = String(item.financeCategoryCode || item.code || "").toUpperCase();
        const name = String(item.financeCategoryName || item.name || "").toUpperCase();
        const referred = String(item.referredName || "").toUpperCase();
        const py = this.getPinyinInitials(item.financeCategoryName || item.name || "");
        return code.includes(q) || name.includes(q) || referred.includes(q) || py.includes(q);
      });
    },
    getPinyinInitials(str) {
      try {
        return pinyin(str || "", { pattern: "first", toneType: "none", type: "array" }).join("").toUpperCase();
      } catch (e) {
        return "";
      }
    }
  }
};
</script>
