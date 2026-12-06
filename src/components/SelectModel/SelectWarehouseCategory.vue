<template>
  <el-select
    v-model="innerValue"
    filterable
    :filter-method="filterMethod"
    clearable
    :multiple="multiple"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    :placeholder="placeholder || (multiple ? '库房分类多选' : '库房分类编码/名称/简码搜索')"
    :disabled="value2"
    no-data-text="无法选择"
    no-match-text="无法选择"
  >
    <el-option
      v-for="item in warehouseCategoryOptions"
      :key="item.warehouseCategoryId"
      :label="item.warehouseCategoryName"
      :value="item.warehouseCategoryId"
    />
  </el-select>
</template>

<script>
import { listWarehouseCategoryAll } from "@/api/foundation/warehouseCategory";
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
      warehouseCategoryOptions: [],
      allWarehouseCategoryOptions: []
    };
  },
  computed: {
    innerValue: {
      get() {
        if (this.multiple) {
          return Array.isArray(this.value) ? this.value : [];
        }
        return this.value;
      },
      set(v) {
        this.$emit("input", v);
      }
    }
  },
  created() {
    this.getList();
  },
  methods: {
    optionsWithSelectedOnly() {
      const all = this.allWarehouseCategoryOptions || [];
      if (this.multiple) {
        const ids = Array.isArray(this.value) ? this.value : [];
        if (!ids.length) return [];
        const idSet = new Set(ids.map(v => String(v)));
        return all.filter(item => idSet.has(String(item.warehouseCategoryId)));
      }
      if (this.value == null || this.value === '') return [];
      const hit = all.find(item => String(item.warehouseCategoryId) === String(this.value));
      return hit ? [hit] : [];
    },
    getList() {
      listWarehouseCategoryAll().then(response => {
        this.allWarehouseCategoryOptions = response || [];
        this.warehouseCategoryOptions = this.optionsWithSelectedOnly();
      });
    },
    filterMethod(query) {
      if (!query || !String(query).trim()) {
        this.warehouseCategoryOptions = this.optionsWithSelectedOnly();
        return;
      }
      const q = query.trim().toUpperCase();
      this.warehouseCategoryOptions = this.allWarehouseCategoryOptions.filter(item => {
        const code = String(item.warehouseCategoryCode || item.code || "").toUpperCase();
        const name = String(item.warehouseCategoryName || item.name || "").toUpperCase();
        const referred = String(item.referredName || "").toUpperCase();
        const py = this.getPinyinInitials(item.warehouseCategoryName || item.name || "");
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
