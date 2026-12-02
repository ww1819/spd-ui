<template>
  <div class="app-container list-page first-inventory-page inv-summary-query">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <div class="ctk-query-top-fields">
          <div class="more-search-dynamic-field more-search-field--select">
            <div class="query-select-wrapper more-search-select-wrap">
              <SelectSupplier v-model="queryParams.supplierId" />
            </div>
          </div>
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="t === 'warehouse' ? 'more-search-field--select' : 'more-search-field--text'"
          >
            <template v-if="t === 'warehouse'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouse v-model="queryParams.warehouseId" :excludeWarehouseType="['设备', '高值']"/>
              </div>
            </template>
            <el-input
              v-else
              v-model="queryParams[t]"
              :placeholder="moreSearchPlaceholderFor(t)"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
        </div>
        <!-- 仅用于读写「更多检索」本地默认，界面不展示 -->
        <more-search-bar
          ref="moreSearchBar"
          class="ctk-more-search-bar--hidden"
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          :storage-key="moreSearchStorageKey"
          :default-types="builtInMoreSearchDefaults"
          :auto-load="false"
          :show-picker="false"
          :show-save="false"
          :show-search-actions="false"
          @change="onMoreSearchTypesChange"
        />

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item label="日期" class="query-item-inline query-item-date-range">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker query-date-start"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker query-date-end"
              />
            </el-form-item>
            <el-form-item prop="isBilling" class="query-item-inline">
              <el-select v-model="queryParams.isBilling" placeholder="计费"
                         clearable class="more-search-short-select">
                <el-option label="是" value="1"/>
                <el-option label="否" value="0"/>
              </el-select>
            </el-form-item>
            <el-form-item prop="materialIsUse" class="query-item-inline">
              <el-select v-model="queryParams.materialIsUse" placeholder="产品档案" clearable class="more-search-short-select">
                <el-option
                  v-for="dict in dict.type.is_use_status"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item class="query-item-inline query-item-zero-stock">
              <el-button
                size="small"
                icon="el-icon-box"
                :class="showZeroStock ? 'spd-btn spd-btn--primary' : 'spd-btn spd-btn--secondary'"
                :type="showZeroStock ? 'primary' : 'default'"
                @click="toggleShowZeroStock"
              >零库存</el-button>
            </el-form-item>
            <div class="ctk-query-actions query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
        >导出</el-button>
        <el-button
          type="primary"
          size="small"
          class="spd-btn spd-btn--primary"
          @click="handlePrint"
        ><i class="el-icon-printer"></i><span>打印</span></el-button>
      </div>
      <div class="list-toolbar-right">
        <div
          class="toolbar-more-search"
          @mouseenter="onToolbarMoreEnter"
          @mouseleave="onToolbarMoreLeave"
        >
          <span class="more-search-label">更多检索</span>
          <el-select
            ref="toolbarMoreSelect"
            v-model="moreSearchTypes"
            multiple
            collapse-tags
            size="small"
            :popper-append-to-body="false"
            placeholder="选择检索条件（可多选）"
            class="more-search-type"
            @change="onMoreSearchTypesChange"
            @visible-change="onToolbarMoreVisibleChange"
          >
            <el-option
              v-for="opt in moreSearchOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </div>
        <el-button
          type="success"
          size="small"
          icon="el-icon-check"
          class="spd-btn"
          @click="saveMoreSearchDefaults"
        >保存查询条件</el-button>
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
        <el-tooltip class="item" effect="dark" content="显隐列" placement="top">
          <el-button size="small" circle icon="el-icon-menu" @click="openColumnDialog" />
        </el-tooltip>
      </div>
    </el-row>

    <table-column-setting-dialog
      :visible.sync="columnDialogVisible"
      :ordered-columns="orderedColumns"
      :visible-count="visibleColumnList.length"
      :total-count="columns.length"
      :active-key="columnActiveKey"
      :can-move-up="canMoveColumnUp"
      :can-move-down="canMoveColumnDown"
      @select-row="selectColumnRow"
      @move="moveColumn"
      @set-visible="setColumnVisible"
      @set-sortable="setColumnSortable"
      @set-width="setColumnWidth"
      @set-align="setColumnAlign"
      @save="saveColumnConfig"
      @init="initColumnConfig"
    />

    <div class="table-container" ref="tablePanel">
    <el-table
      ref="invDetailTable"
      class="inv-detail-main-table"
      :key="'inv-summary-table-' + tableColumnEpoch"
      v-loading="loading"
      :data="inventoryList"
      :row-key="getDetailRowKey"
      :row-class-name="invDetailRowClassName"
      @selection-change="handleSelectionChange"
      @row-dblclick="handleDetailRowDblclick"
      :height="tableHeight"
      border
      stripe
    >
      <el-table-column type="selection" width="48" align="center" header-align="center" class-name="inv-select-col col-serial-center"/>
      <el-table-column label="序号" width="48" align="center" header-align="center" class-name="inv-index-col col-serial-center" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="col-serial-center-text">{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
        </template>
      </el-table-column>
      <template v-for="item in tableColumnItems">
        <el-table-column
          v-if="Number(item.col.key) === 0"
          :key="'tc-' + tableColumnEpoch + '-0'"
          label="产品编码"
          prop="materialCode"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialCode"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 1"
          :key="'tc-' + tableColumnEpoch + '-1'"
          label="产品名称"
          prop="materialName"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialName"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 2"
          :key="'tc-' + tableColumnEpoch + '-2'"
          label="规格"
          prop="materialSpeci"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortBySpeci"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 3"
          :key="'tc-' + tableColumnEpoch + '-3'"
          label="型号"
          prop="materialModel"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByModel"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 4"
          :key="'tc-' + tableColumnEpoch + '-4'"
          label="单位"
          prop="unitName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByUnitName"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 5"
          :key="'tc-' + tableColumnEpoch + '-5'"
          label="单价"
          prop="unitPrice"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.unitPrice">{{ scope.row.unitPrice | formatPrice }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 6"
          :key="'tc-' + tableColumnEpoch + '-6'"
          label="数量"
          prop="materialQty"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialQty"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 7"
          :key="'tc-' + tableColumnEpoch + '-7'"
          label="金额"
          prop="materialAmt"
          label-class-name="list-th-accent"
          header-cell-class-name="list-th-accent"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :sort-method="sortByMaterialAmt"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.materialAmt">{{ scope.row.materialAmt | formatCurrency}}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 8"
          :key="'tc-' + tableColumnEpoch + '-8'"
          label="计费"
          prop="isBilling"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.isBilling) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.isBilling) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 9"
          :key="'tc-' + tableColumnEpoch + '-9'"
          label="启用"
          prop="materialIsUse"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span
              class="material-yn-btn"
              :class="isMaterialYesValue(scope.row.materialIsUse) ? 'material-yn-btn--yes' : 'material-yn-btn--no'"
            >{{ isMaterialYesValue(scope.row.materialIsUse) ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 10"
          :key="'tc-' + tableColumnEpoch + '-10'"
          label="注册证号"
          prop="registerNo"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.registerNo || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 11"
          :key="'tc-' + tableColumnEpoch + '-11'"
          label="注册证有效期"
          prop="periodDate"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        >
          <template slot-scope="scope">
            <span v-if="scope.row.periodDate">{{ parseTime(scope.row.periodDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-else-if="Number(item.col.key) === 12"
          :key="'tc-' + tableColumnEpoch + '-12'"
          label="仓库"
          prop="warehouseName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 13"
          :key="'tc-' + tableColumnEpoch + '-13'"
          label="厂家"
          prop="factoryName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
        <el-table-column
          v-else-if="Number(item.col.key) === 14"
          :key="'tc-' + tableColumnEpoch + '-14'"
          label="供应商"
          prop="supplierName"
          show-overflow-tooltip
          resizable
          :sortable="!!item.col.sortable"
          :align="item.col.align || 'center'"
          header-align="center"
          :width="item.col.width"
        />
      </template>
      <el-table-column
        v-for="col in hisChargeItemColumnDefs"
        :key="'his-charge-' + col.key"
        :label="col.label"
        :width="col.width"
        align="center"
        show-overflow-tooltip
        resizable
      >
        <template slot-scope="scope">
          <span>{{ col.text(scope.row) }}</span>
        </template>
      </el-table-column>

    </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>总数量: <span class="summary-num">{{ totalInfo.totalQty != null ? totalInfo.totalQty : 0 }}</span>，总金额: <span class="summary-amt">{{ (totalInfo.totalAmt != null ? totalInfo.totalAmt : 0) | formatCurrency }}</span>，当前页数量: <span class="summary-num">{{ pageTotalQty }}</span>，当前页金额: <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <div class="pagination-container">
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </div>
    </div>

  </div>
</template>

<script>
import { listInventorySummary } from "@/api/warehouse/inventory";
import { exportWarehouseInventorySummaryStyledXlsx } from "@/utils/departmentOutSummaryExport";
import SelectMaterial from "@/components/SelectModel/SelectMaterial";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import SelectSupplier from "@/components/SelectModel/SelectSupplier";
import RightToolbar from "@/components/RightToolbar";
import TableColumnSettingDialog from "@/components/TableColumnSettingDialog";
import { createTableColumnSettingsMixin } from "@/mixins/tableColumnSettings";
import hisChargeItemTableColumnsMixin from "@/mixins/hisChargeItemTableColumns";
import { listWarehouse } from "@/api/foundation/warehouse";

function createDefaultSecondSummaryColumns() {
  return [
    { key: 0, label: "产品编码", visible: true, width: 100, align: "center", sortable: true },
    { key: 1, label: "产品名称", visible: true, width: 160, align: "center", sortable: true },
    { key: 2, label: "规格", visible: true, width: 100, align: "center", sortable: true },
    { key: 3, label: "型号", visible: true, width: 100, align: "center", sortable: true },
    { key: 4, label: "单位", visible: true, width: 80, align: "center", sortable: true },
    { key: 5, label: "单价", visible: true, width: 120, align: "center", sortable: false },
    { key: 6, label: "数量", visible: true, width: 80, align: "center", sortable: true },
    { key: 7, label: "金额", visible: true, width: 120, align: "center", sortable: true },
    { key: 8, label: "计费", visible: true, width: 55, align: "center", sortable: false },
    { key: 9, label: "启用", visible: true, width: 55, align: "center", sortable: false },
    { key: 10, label: "注册证号", visible: true, width: 180, align: "center", sortable: false },
    { key: 11, label: "注册证有效期", visible: true, width: 120, align: "center", sortable: false },
    { key: 12, label: "仓库", visible: true, width: 120, align: "center", sortable: false },
    { key: 13, label: "厂家", visible: true, width: 120, align: "center", sortable: false },
    { key: 14, label: "供应商", visible: true, width: 160, align: "center", sortable: false }
  ];
}

export default {
  name: "secondInventory",
  dicts: ['is_use_status'],
  mixins: [
    hisChargeItemTableColumnsMixin,
    createTableColumnSettingsMixin({
      createDefaultColumns: createDefaultSecondSummaryColumns,
      configKey: "inventory_second_summary_columns",
      tableRef: "invDetailTable",
      initMode: "persist"
    })
  ],
  components: {SelectMaterial,SelectWarehouse,SelectSupplier,RightToolbar,TableColumnSettingDialog},
  data() {
    return {
      hisChargeFlatRow: true,
      loading: true,
      activeName: 'first',
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      inventoryList: [],
      totalInfo:{
        totalQty: 0,
        totalAmt:0
      },
      title: "",
      open: false,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        materialId: null,
        warehouseId: null,
        materialName: null,
        materialSpeci: null,
        materialModel: null,
        supplierId: null,
        beginDate: null,
        endDate: null,
        isBilling: null,
        materialIsUse: null,
        hisChargeItemId: null
      },
      form: {},
      rules: {
      },
      showZeroStock: false,
      moreSearchTypes: [],
      moreSearchOptions: [
        { value: "materialName", label: "产品名称" },
        { value: "materialSpeci", label: "规格" },
        { value: "materialModel", label: "型号" },
        { value: "hisChargeItemId", label: "收费项目ID" },
        { value: "warehouse", label: "仓库" }
      ],
      selectedRowKeys: [],
      tableHeight: 400,
      toolbarMoreHover: false,
      toolbarMoreCloseTimer: null
    };
  },
  computed: {
    moreSearchStorageKey() {
      return "spd.warehouse.inventory.second.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      return ["materialName", "materialSpeci", "materialModel", "hisChargeItemId", "warehouse"];
    },
    pageTotalQty() {
      return (this.inventoryList || []).reduce((s, r) => s + Number(r.materialQty || 0), 0);
    },
    pageTotalAmtFormatted() {
      const amt = (this.inventoryList || []).reduce((s, r) => s + Number(r.materialAmt || 0), 0);
      return this.$options.filters && this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(amt)
        : String(this.formatAmount(amt));
    },
  },
  created() {
    // A2：与到货验收一致，先画查询壳，再延后拉列配置与列表
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange();
  },
  mounted() {
    listWarehouse().then((res) => {
      this.restaurants = res.rows;
    });
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
      requestAnimationFrame(() => {
        this.loadUserColumnConfig().finally(() => {
          this.getList();
        });
      });
    });
    window.addEventListener('resize', this.updateTableHeight);
  },
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    this.clearToolbarMoreCloseTimer();
    window.removeEventListener('resize', this.updateTableHeight);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  methods: {
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.invDetailTable && this.$refs.invDetailTable.doLayout) {
              this.$refs.invDetailTable.doLayout();
            }
          });
        }
      });
    },
    moreSearchPlaceholderFor(t) {
      const map = {
        materialName: "产品编码/名称/简码",
        materialSpeci: "规格模糊",
        materialModel: "型号模糊",
        hisChargeItemId: "收费项目ID模糊"
      };
      return map[t] || "请输入";
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.loadDefaults === "function") {
        return bar.loadDefaults();
      }
      const fallback = this.builtInMoreSearchDefaults.slice();
      try {
        const raw = localStorage.getItem(this.moreSearchStorageKey);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return fallback;
        const allow = new Set(this.moreSearchOptions.map(o => o.value));
        const cleaned = parsed.filter(v => allow.has(v));
        return cleaned.length ? cleaned : fallback;
      } catch (e) {
        return fallback;
      }
    },
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || []);
      if (!set.has("warehouse")) target.warehouseId = null;
      if (!set.has("materialName")) target.materialName = null;
      if (!set.has("materialSpeci")) target.materialSpeci = null;
      if (!set.has("materialModel")) target.materialModel = null;
      if (!set.has("hisChargeItemId")) target.hisChargeItemId = null;
    },
    onMoreSearchTypesChange() {
      this.applyMoreSearchToQueryParams(this.queryParams);
    },
    saveMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.saveDefaults === 'function') {
        bar.saveDefaults();
      }
    },
    clearToolbarMoreCloseTimer() {
      if (this.toolbarMoreCloseTimer) {
        clearTimeout(this.toolbarMoreCloseTimer);
        this.toolbarMoreCloseTimer = null;
      }
    },
    setToolbarMoreVisible(visible) {
      const sel = this.$refs.toolbarMoreSelect;
      if (!sel) return;
      if (sel.visible === visible) return;
      sel.visible = visible;
      if (!visible && typeof sel.blur === 'function') {
        sel.blur();
      }
    },
    onToolbarMoreEnter() {
      this.toolbarMoreHover = true;
      this.clearToolbarMoreCloseTimer();
      this.setToolbarMoreVisible(true);
    },
    onToolbarMoreLeave() {
      this.toolbarMoreHover = false;
      this.clearToolbarMoreCloseTimer();
      this.toolbarMoreCloseTimer = setTimeout(() => {
        if (!this.toolbarMoreHover) {
          this.setToolbarMoreVisible(false);
        }
      }, 280);
    },
    onToolbarMoreVisibleChange(visible) {
      if (!visible) {
        this.toolbarMoreHover = false;
      }
    },
    /** 与库存明细/耗材产品档案一致：是否类字段为「是」（值为 1） */
    isMaterialYesValue(val) {
      return val === '1' || val === 1;
    },
    sortByStr(a, b, getVal) {
      const va = (getVal(a) || '').toString().trim();
      const vb = (getVal(b) || '').toString().trim();
      return va.localeCompare(vb, 'zh-CN');
    },
    sortByNum(a, b, prop) {
      const va = Number(a[prop]);
      const vb = Number(b[prop]);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      return va - vb;
    },
    sortByMaterialCode(a, b) { return this.sortByStr(a, b, r => r.materialCode || ''); },
    sortByMaterialName(a, b) { return this.sortByStr(a, b, r => r.materialName || ''); },
    sortBySpeci(a, b) { return this.sortByStr(a, b, r => r.materialSpeci || ''); },
    sortByModel(a, b) { return this.sortByStr(a, b, r => r.materialModel || ''); },
    sortByUnitName(a, b) { return this.sortByStr(a, b, r => r.unitName || ''); },
    sortByMaterialQty(a, b) { return this.sortByNum(a, b, 'materialQty'); },
    sortByMaterialAmt(a, b) { return this.sortByNum(a, b, 'materialAmt'); },
    querySearchAsync(queryString, cb) {
      const res = this.restaurants;
      if(res.length>0) {
        res.forEach(item => {
          item.value = item.name;
        })
      }

      let results = res.filter(item => {
        return item.value.toLowerCase().indexOf(queryString.toLowerCase()) !== -1;
      })
      cb(results);
    },
    buildListQueryParams(extra = {}) {
      const params = { ...this.queryParams, ...extra };
      this.applyMoreSearchToQueryParams(params);
      if (this.showZeroStock) {
        params.onlyZeroQty = true;
        delete params.excludeZeroQty;
      } else {
        params.excludeZeroQty = true;
        delete params.onlyZeroQty;
      }
      return params;
    },
    toggleShowZeroStock() {
      this.showZeroStock = !this.showZeroStock;
      this.handleQuery();
    },
    getList() {
      this.loading = true;
      listInventorySummary(this.buildListQueryParams()).then(response => {
        const rows = Array.isArray(response) ? response : (response.rows || []);
        this.inventoryList = rows.map((item, idx) => {
          const pageBase = ((this.queryParams.pageNum || 1) - 1) * (this.queryParams.pageSize || 10);
          return {
            ...item,
            _rowKey: `${pageBase + idx}_${item.id || ''}_${item.materialCode || ''}_${item.warehouseName || ''}`
          };
        });
        this.total = response.total != null ? response.total : (this.inventoryList || []).length;
        this.totalInfo = response.totalInfo || { totalAmt: 0, totalQty: 0 };
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
        this.$nextTick(() => this.updateTableHeight());
      }).catch(error => {
        console.error('汇总数据加载失败:', error);
        this.inventoryList = [];
        this.total = 0;
        this.selectedRowKeys = [];
        this.ids = [];
        this.loading = false;
      });
    },
    getDetailRowKey(row) {
      return (row && row._rowKey) || (row && row.id) || '';
    },
    invDetailRowClassName({ row }) {
      const key = this.getDetailRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'inv-row-selected';
      }
      return '';
    },
    handleDetailRowDblclick(row) {
      const table = this.$refs.invDetailTable;
      if (!table || !row) return;
      const key = this.getDetailRowKey(row);
      const storeSelection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = !!(key && (
        this.selectedRowKeys.indexOf(key) !== -1 ||
        storeSelection.some(r => this.getDetailRowKey(r) === key)
      ));
      table.toggleRowSelection(row, !selected);
    },
    cancel() {
      this.open = false;
      this.reset();
    },
    reset() {
      this.form = {
        id: null,
        qty: null,
        materialId: null,
        warehouseId: null,
        unitPrice: null,
        batchNo: null,
        materialNo: null,
        materialDate: null,
        warehouseDate: null
      };
      this.resetForm("form");
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.materialName = null;
      this.queryParams.materialSpeci = null;
      this.queryParams.materialModel = null;
      this.queryParams.supplierId = null;
      this.queryParams.warehouseId = null;
      this.queryParams.hisChargeItemId = null;
      this.queryParams.beginDate = null;
      this.queryParams.endDate = null;
      this.queryParams.isBilling = null;
      this.queryParams.materialIsUse = null;
      this.showZeroStock = false;
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.onMoreSearchTypesChange();
      this.handleQuery();
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!==1
      this.multiple = !selection.length
      this.selectedRowKeys = (selection || []).map(row => this.getDetailRowKey(row))
    },
    async handleExport() {
      const requestParams = this.buildListQueryParams({ pageNum: 1, pageSize: 10000 });
      this.loading = true;
      try {
        const response = await listInventorySummary(requestParams);
        const rows = Array.isArray(response) ? response : (response.rows || []);
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可导出');
          return;
        }
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        await exportWarehouseInventorySummaryStyledXlsx({
          rows,
          beginDate: this.queryParams.beginDate || '',
          endDate: this.queryParams.endDate || this.queryParams.beginDate || '',
          fileName: `库存汇总查询表${dateStr}.xlsx`,
        });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('导出失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    /** 拉取全量汇总后进入打印预览页（与库存明细同口径：纵向/横向、缩放） */
    async handlePrint() {
      const requestParams = this.buildListQueryParams({ pageNum: 1, pageSize: 100000 });
      this.loading = true;
      try {
        const response = await listInventorySummary(requestParams);
        const rows = Array.isArray(response) ? response : (response.rows || []);
        if (!rows.length) {
          this.$message && this.$message.warning('暂无数据可打印');
          return;
        }
        const now = new Date();
        const titleDate = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
        sessionStorage.setItem('spd_inventory_summary_print_payload', JSON.stringify({
          rows,
          titleDate
        }));
        const from = encodeURIComponent(this.$route.fullPath || '/');
        this.$router.push({ path: '/print/inventory-summary', query: { from } });
      } catch (e) {
        console.error(e);
        this.$message && this.$message.error('打开打印预览失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
  }

};
</script>

<style>
.app-container.first-inventory-page {
  padding-top: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  padding-bottom: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}

.first-inventory-page .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  flex: 0 0 auto !important;
  gap: 12px !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
  overflow: visible !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary {
  flex: 0 1 auto;
  min-width: 0;
  font-size: 14px;
  line-height: 32px;
  /* 文字与明细表头同色 */
  color: #404854 !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-label {
  font-weight: 700;
  color: #404854 !important;
}
.first-inventory-page .pagination-wrapper .pagination-summary .summary-num {
  color: #404854 !important;
  font-weight: 600;
}
html body .app-container.first-inventory-page .pagination-wrapper .pagination-summary .summary-amt,
.first-inventory-page .pagination-wrapper .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}

/* 产品名称/单价/数量/金额 表头 #513AEF */
html body .app-container.first-inventory-page .inv-detail-main-table.el-table th.list-th-accent,
html body .app-container.first-inventory-page .inv-detail-main-table.el-table th.list-th-accent.el-table__cell,
html body .app-container.first-inventory-page .inv-detail-main-table.el-table th.list-th-accent > .cell,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.list-th-accent > .cell,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent > .cell,
html body .app-container.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}
.first-inventory-page .pagination-wrapper .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 32px !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: auto !important;
  padding: 0 4px !important;
  flex: 0 0 auto !important;
  overflow: visible !important;
  background: transparent !important;
}
.first-inventory-page .pagination-wrapper .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
  padding: 0 !important;
  white-space: nowrap;
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}

.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}

.first-inventory-page .el-table th .cell {
  white-space: nowrap;
}

/* 表头/行高与库存明细查询完全一致（42px） */
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th,
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.first-inventory-page .inv-detail-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret {
  left: 7px !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
.first-inventory-page .inv-detail-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
.first-inventory-page .inv-detail-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
.first-inventory-page .inv-detail-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}
.first-inventory-page .inv-detail-main-table .el-table__header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-header-wrapper th .cell,
.first-inventory-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell,
.first-inventory-page .inv-detail-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

.inv-summary-query .ctk-list-toolbar .toolbar-more-search .more-search-type,
.inv-summary-query .ctk-list-toolbar .toolbar-more-search .more-search-type.el-select,
.inv-summary-query .ctk-list-toolbar .toolbar-more-search .el-select {
  width: 160px !important;
  min-width: 160px !important;
  max-width: 160px !important;
  height: 32px !important;
  overflow: visible !important;
}
.inv-summary-query .ctk-list-toolbar .toolbar-more-search .el-select > .el-input,
.inv-summary-query .ctk-list-toolbar .toolbar-more-search .el-select .el-input__inner {
  width: 160px !important;
  max-width: 160px !important;
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
}
.inv-summary-query .ctk-list-toolbar .toolbar-more-search .el-select-dropdown {
  min-width: 160px !important;
}

/* 勾选/序号列 sticky：横滑钉左，宽度与选择列一致（48） */
.first-inventory-page .inv-detail-main-table.el-table {
  position: relative;
}
.first-inventory-page .inv-detail-main-table th.inv-select-col,
.first-inventory-page .inv-detail-main-table td.inv-select-col,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection,
.first-inventory-page .inv-detail-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
.first-inventory-page .inv-detail-main-table th.inv-index-col,
.first-inventory-page .inv-detail-main-table td.inv-index-col {
  position: sticky !important;
  left: 48px !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
}
.first-inventory-page .inv-detail-main-table th.inv-select-col,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection,
.first-inventory-page .inv-detail-main-table th.inv-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr:not(.inv-row-selected):not(:hover) > td.inv-index-col {
  background-color: #fff !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row--striped:not(.inv-row-selected):not(:hover) > td.inv-index-col {
  background-color: #fafafa !important;
}
.first-inventory-page .inv-detail-main-table td.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table td.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table td.inv-index-col .cell,
.first-inventory-page .inv-detail-main-table th.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table th.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table th.inv-index-col .cell {
  background-color: transparent !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row,
.first-inventory-page .inv-detail-main-table .el-table__body tr.el-table__row:hover {
  transition: none !important;
  transform: none !important;
  box-shadow: none !important;
}

.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td.inv-index-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr:hover > td.inv-index-col .cell {
  background-color: #D6EBFF !important;
  background: #D6EBFF !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td.inv-index-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected > td.inv-index-col .cell {
  background-color: #B8DAFF !important;
  background: #B8DAFF !important;
}
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td.inv-select-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td.el-table-column--selection,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td.inv-index-col,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td.inv-select-col .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td.el-table-column--selection .cell,
.first-inventory-page .inv-detail-main-table .el-table__body tr.inv-row-selected:hover > td.inv-index-col .cell {
  background-color: #A0CBFF !important;
  background: #A0CBFF !important;
}

/* 计费/启用：与库存明细同款是/否胶囊 */
.first-inventory-page .material-yn-btn {
  display: inline-block;
  min-width: 36px;
  padding: 1px 10px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  cursor: default;
  user-select: none;
  box-sizing: border-box;
  font-weight: 500;
  border: 1px solid transparent;
}
.first-inventory-page .material-yn-btn--yes {
  color: #1d4ed8;
  background-color: #eff6ff;
  border-color: #bfdbfe;
}
.first-inventory-page .material-yn-btn--no {
  color: #64748b;
  background-color: #f8fafc;
  border-color: #e2e8f0;
}
</style>

<style scoped>
.app-container {
  margin-top: 0;
  padding-top: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 2px;
}

.query-select-wrapper {
  width: 180px;
}

.more-search-dynamic-field {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  height: 32px;
}
.more-search-label {
  color: #606266;
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
}

.ctk-query-top-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
  box-sizing: border-box;
}
.ctk-more-search-bar--hidden {
  display: none !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}
.more-search-type {
  width: 160px;
  min-width: 160px;
  max-width: 160px;
}
.more-search-input--dynamic {
  width: 180px;
}

.query-row-second {
  margin-top: 0;
  margin-bottom: 0;
}

.query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  width: 100%;
  gap: 8px;
  padding-bottom: 0;
}

.query-row-second-inner .el-form-item {
  flex: 0 0 auto;
  margin-bottom: 0 !important;
  margin-right: 0;
  white-space: nowrap;
}

.query-row-second-inner .el-form-item .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.ctk-query-actions {
  margin-left: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.query-item-date-range .query-date-start,
.query-item-date-range .query-date-end {
  width: 138px;
}
.query-item-date-range .query-date-start {
  margin-right: 6px;
}
.query-item-date-range .query-date-end {
  margin-left: 6px;
}
.query-item-date-range .query-date-sep {
  margin: 0 2px;
  flex-shrink: 0;
}

.query-item-zero-stock {
  margin-right: 0;
  vertical-align: middle;
}
.query-item-zero-stock .el-button {
  min-width: 72px;
}

.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  margin-left: 0;
  margin-right: 0;
  flex: 0 0 auto;
}

.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}
.ctk-list-toolbar .list-toolbar-right {
  flex-wrap: nowrap !important;
  flex-shrink: 0;
}

.table-container {
  margin-top: 0;
  margin-bottom: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  margin-left: 0;
  margin-right: 0;
  position: relative;
  flex: 1 1 auto;
}

.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.table-container ::v-deep .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}

/* 与库存明细一致：表头/单元格左右 6px，上下由 42px 行高控制 */
.table-container ::v-deep .inv-detail-main-table th.el-table__cell {
  padding: 0 6px !important;
}

.table-container ::v-deep .inv-detail-main-table td.el-table__cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}

.table-container ::v-deep .inv-detail-main-table thead th.el-table__cell > .cell,
.table-container ::v-deep .inv-detail-main-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: normal;
}

.table-container ::v-deep .inv-detail-main-table .cell {
  padding-left: 6px;
  padding-right: 6px;
}

.table-container ::v-deep .el-table th.col-serial-center .cell,
.table-container ::v-deep .el-table td.col-serial-center .cell {
  text-align: center !important;
  justify-content: center;
}

.table-container ::v-deep .col-serial-center-text {
  display: block;
  width: 100%;
  text-align: center;
}

/* 导出旁打印按钮间距（与库存明细一致） */
.first-inventory-page .list-toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
