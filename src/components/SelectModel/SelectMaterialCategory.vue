<template>
  <el-select
    v-model="innerValue"
    filterable
    :filter-method="filterMethod"
    clearable
    :multiple="multiple"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    :placeholder="placeholder || (multiple ? '材料类别多选' : '材料类别编码/名称/拼音搜索')"
    :disabled="value2"
    no-data-text="无法选择"
    no-match-text="无法选择"
  >
    <el-option
      v-for="item in materialCategoryOptions"
      :key="item.materialCategoryId"
      :label="buildOptionLabel(item)"
      :value="normalizeId(item.materialCategoryId)"
    />
  </el-select>
</template>

<script>
import { listMaterialCategoryAll, getMaterialCategory } from "@/api/foundation/materialCategory";
import { pinyin } from "pinyin-pro";

export default {
  props: {
    value: {
      type: [String, Number, Array],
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
      materialCategoryOptions: [],
      allMaterialCategoryOptions: []
    };
  },
  computed: {
    innerValue: {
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
      // 材料类别多为 UUID 字符串，保持原样；纯数字再转 Number
      if (typeof v === 'number') return v;
      const s = String(v).trim();
      if (/^\d+$/.test(s)) return Number(s);
      return s;
    },
    optionsWithSelectedOnly() {
      const all = this.allMaterialCategoryOptions || [];
      if (this.multiple) {
        const ids = Array.isArray(this.value) ? this.value : [];
        if (!ids.length) return [];
        const idSet = new Set(ids.map(v => String(v)));
        return all.filter(item => idSet.has(String(item.materialCategoryId)));
      }
      if (this.value == null || this.value === '') return [];
      const hit = all.find(item => String(item.materialCategoryId) === String(this.value));
      return hit ? [hit] : [];
    },
    syncSelectedOptions() {
      if (!this.allMaterialCategoryOptions.length) return;
      this.materialCategoryOptions = this.optionsWithSelectedOnly();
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
      const exists = (this.materialCategoryOptions || []).some(
        item => String(item.materialCategoryId) === String(id)
      );
      if (exists) return;
      const hit = (this.allMaterialCategoryOptions || []).find(
        item => String(item.materialCategoryId) === String(id)
      );
      if (hit) {
        this.materialCategoryOptions = [hit, ...(this.materialCategoryOptions || [])];
        return;
      }
      getMaterialCategory(id).then(response => {
        const row = response && response.data ? response.data : response;
        if (row && row.materialCategoryId != null) {
          this.allMaterialCategoryOptions = [
            row,
            ...(this.allMaterialCategoryOptions || []).filter(
              i => String(i.materialCategoryId) !== String(row.materialCategoryId)
            )
          ];
          this.materialCategoryOptions = [
            row,
            ...(this.materialCategoryOptions || []).filter(
              i => String(i.materialCategoryId) !== String(row.materialCategoryId)
            )
          ];
        }
      }).catch(() => {});
    },
    getList() {
      listMaterialCategoryAll().then(response => {
        const rows = Array.isArray(response)
          ? response
          : (response && (response.rows || response.data)) || [];
        this.allMaterialCategoryOptions = rows;
        this.syncSelectedOptions();
      });
    },
    filterMethod(query) {
      if (!query || !String(query).trim()) {
        this.materialCategoryOptions = this.optionsWithSelectedOnly();
        this.ensureSelectedOption();
        return;
      }
      const q = query.trim().toUpperCase();
      this.materialCategoryOptions = this.allMaterialCategoryOptions.filter(item => {
        const code = String(item.materialCategoryCode || "").toUpperCase();
        const name = String(item.materialCategoryName || "").toUpperCase();
        const py = this.getPinyinInitials(item.materialCategoryName || "");
        const fullPy = this.getPinyinFull(item.materialCategoryName || "");
        const pinyinCode = String(item.pinyinCode || "").toUpperCase();
        return code.includes(q) || name.includes(q) || py.includes(q) || fullPy.includes(q) || pinyinCode.includes(q);
      });
    },
    buildOptionLabel(item) {
      const code = item.materialCategoryCode || "";
      const name = item.materialCategoryName || "";
      const pinyinCode = item.pinyinCode || "";
      const parts = [code, name, pinyinCode].filter(Boolean);
      return parts.length ? parts.join(" / ") : (item.materialCategoryId || "");
    },
    getPinyinInitials(str) {
      try {
        return pinyin(str || "", { pattern: "first", toneType: "none", type: "array" }).join("").toUpperCase();
      } catch (e) {
        return "";
      }
    },
    getPinyinFull(str) {
      try {
        return pinyin(str || "", { toneType: "none", type: "array" }).join("").toUpperCase();
      } catch (e) {
        return "";
      }
    }
  }
};
</script>
